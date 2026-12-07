import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { exigirSenha, sufixoUnico } from '../support/ambiente.js';
import {
  abrirFicha,
  cadastrarCliente,
  cadastrarTecido,
  campo,
  criarPedido,
  entrarPelaLanding,
  escolherOpcao,
  irPara,
  linhaDoEstoque,
  registrarEntrada,
} from '../support/passos.js';

test.beforeAll(() => exigirSenha());

// CT-SIS-01: fluxo completo do revendedor, do primeiro acesso à interação registrada.
// Passa por front-end, API e banco. Preço 10,00/m: 12,5 m custam R$ 125,00.
test('CT-SIS-01: fluxo completo do revendedor (pedido, estoque, cancelamento e interação)', async ({ page }) => {
  const sufixo = sufixoUnico();
  const cliente = `E2E Cliente ${sufixo}`;
  const tecido = `E2E Tecido ${sufixo}`;

  await test.step('entrar pela landing e fazer login', async () => {
    await entrarPelaLanding(page);
  });

  await test.step('cadastrar cliente', async () => {
    await cadastrarCliente(page, cliente);
  });

  await test.step('cadastrar tecido', async () => {
    await cadastrarTecido(page, tecido, '10.00');
  });

  await test.step('registrar entrada de 40 m', async () => {
    await registrarEntrada(page, { tecido, cor: 'azul', codigo: '77', metragem: '40' });
    const linha = linhaDoEstoque(page, tecido);
    await expect(linha).toContainText('77');
    await expect(linha).toContainText('Azul'); // a cor é normalizada: só a primeira letra maiúscula
    await expect(linha).toContainText('40 m');
  });

  let numeroPedido;
  await test.step('criar pedido de 12,5 m', async () => {
    await criarPedido(page, { cliente, tecido, metragem: '12.5' });
    const aviso = page.getByRole('status').filter({ hasText: 'criado' });
    await expect(aviso).toContainText(/R\$\s125,00/);
    await expect(aviso).toContainText('Em aberto');
    numeroPedido = (await aviso.innerText()).match(/#P-\d+/)[0];
  });

  await test.step('conferir 27,5 m no estoque', async () => {
    await irPara(page, 'Estoque');
    await expect(linhaDoEstoque(page, tecido)).toContainText('27,5 m');
  });

  await test.step('ver o pedido no Histórico de Vendas', async () => {
    await irPara(page, 'Histórico de Vendas');
    await page.getByLabel('Buscar').fill(cliente);
    const linha = page.getByRole('row').filter({ hasText: numeroPedido });
    await expect(linha).toContainText(cliente);
    await expect(linha).toContainText(/R\$\s125,00/);
    await expect(linha).toContainText('Em aberto');
  });

  await test.step('cancelar o pedido pela ficha do cliente', async () => {
    await abrirFicha(page, cliente);
    await page.getByRole('button', { name: 'Pedidos', exact: true }).click();
    await page.getByRole('button', { name: 'Cancelar pedido' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Confirmar' }).click();
    await expect(page.getByRole('button', { name: 'Cancelar pedido' })).toHaveCount(0);
    await expect(page.getByText(numeroPedido)).toBeVisible();
    await expect(page.getByText('Cancelado', { exact: true })).toBeVisible();
  });

  await test.step('conferir 40 m de volta no estoque', async () => {
    await irPara(page, 'Estoque');
    await expect(linhaDoEstoque(page, tecido)).toContainText('40 m');
  });

  await test.step('o pedido cancelado continua no Histórico, com o selo Cancelado', async () => {
    await irPara(page, 'Histórico de Vendas');
    await page.getByLabel('Buscar').fill(cliente);
    const linha = page.getByRole('row').filter({ hasText: numeroPedido });
    await expect(linha).toContainText('Cancelado');
  });

  await test.step('registrar uma interação pela ficha', async () => {
    const descricao = `Conversa de teste ${sufixo}`;
    await abrirFicha(page, cliente);
    await page.getByRole('button', { name: 'Registrar interação', exact: true }).click();
    await escolherOpcao(campo(page, 'Tipo *'), 'WhatsApp');
    await campo(page, 'Descrição *').fill(descricao);
    await page.getByRole('button', { name: 'Registrar', exact: true }).click();
    await expect(page.getByText(descricao)).toBeVisible();
  });
});

// CT-SIS-02: pedido acima do saldo é recusado e nada é gravado (regra 6.1: tudo ou nada).
test('CT-SIS-02: pedido acima do saldo mostra "Estoque insuficiente" e nada é gravado', async ({ page }) => {
  const sufixo = sufixoUnico();
  const cliente = `E2E Cliente ${sufixo}`;
  const tecido = `E2E Tecido ${sufixo}`;

  await entrarPelaLanding(page);
  await cadastrarCliente(page, cliente);
  await cadastrarTecido(page, tecido, '10.00');
  await registrarEntrada(page, { tecido, cor: 'verde', codigo: '88', metragem: '10' });
  await expect(linhaDoEstoque(page, tecido)).toContainText('10 m');

  await test.step('pedir 50 m, com saldo de 10 m', async () => {
    await criarPedido(page, { cliente, tecido, metragem: '50' });
    await expect(page.getByRole('alert').filter({ hasText: 'Estoque insuficiente' })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'criado' })).toHaveCount(0);
  });

  await test.step('o saldo do estoque não mudou', async () => {
    await irPara(page, 'Estoque');
    await expect(linhaDoEstoque(page, tecido)).toContainText('10 m');
  });

  await test.step('nenhum pedido foi gravado para o cliente', async () => {
    await abrirFicha(page, cliente);
    await page.getByRole('button', { name: 'Pedidos', exact: true }).click();
    await expect(page.getByText('Nenhum pedido registrado.')).toBeVisible();
  });
});

// Imagens pequenas ficam em e2e/fixtures; o arquivo de 2,1 MB é gerado aqui, em tempo de execução.
const fixture = (nome) => fileURLToPath(new URL(`../fixtures/${nome}`, import.meta.url));

// CT-SIS-03: foto do tecido enviada pelo sistema (guardada no PostgreSQL, tabela tecido_foto).
// O front reduz a imagem e a reenvia como JPEG; os testes de formato e de tamanho da API (GIF renomeado,
// mais de 2 MB, sem login) são feitos direto na API, com o token da sessão, porque a tela filtra antes.
test('CT-SIS-03: envia, troca e remove a foto do tecido; a API recusa arquivo inválido', async ({ page }) => {
  const sufixo = sufixoUnico();
  const tecido = `E2E Foto ${sufixo}`;
  const card = () => page.getByRole('heading', { name: tecido }).locator('xpath=ancestor::div[.//button[normalize-space()="Editar"]][1]');
  const fotoDoCard = () => card().locator('img');
  const editar = async () => {
    await card().getByRole('button', { name: 'Editar' }).click();
    await expect(page.getByRole('heading', { name: 'Editar Tecido' })).toBeVisible();
  };
  const escolher = (arquivo) => page.locator('input[type="file"]').setInputFiles(arquivo);
  const salvar = () => page.getByRole('button', { name: 'Salvar' }).click();

  await entrarPelaLanding(page);
  await cadastrarTecido(page, tecido, '10.00');

  await test.step('sem foto, o card mostra a trama (nenhuma imagem)', async () => {
    await expect(card().getByRole('img', { name: `${tecido}: sem foto` })).toBeVisible();
    await expect(fotoDoCard()).toHaveCount(0);
  });

  await test.step('envia um PNG e a foto aparece no card', async () => {
    await editar();
    await escolher(fixture('tecido.png'));
    await expect(page.getByAltText('Prévia da foto do tecido')).toBeVisible();
    await salvar();
    await expect(fotoDoCard()).toBeVisible();
    await expect.poll(() => fotoDoCard().evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  });

  const url = await fotoDoCard().getAttribute('src');

  await test.step('GET da foto sem login responde 200 e POST sem login responde 401', async () => {
    const sem = await page.context().browser().newContext();
    const publico = await sem.request.get(url);
    expect(publico.status()).toBe(200);
    expect(publico.headers()['content-type']).toContain('image/');
    const envio = await sem.request.post(url.split('?')[0], {
      multipart: { arquivo: { name: 'a.png', mimeType: 'image/png', buffer: readFileSync(fixture('tecido.png')) } },
    });
    expect(envio.status()).toBe(401);
    await sem.close();
  });

  // Envio direto à API com o token da sessão: GIF renomeado e arquivo maior que 2 MB.
  const enviarNaApi = (nome, tipo, bytes) => page.evaluate(async ({ url, nome, tipo, bytes }) => {
    const procurar = (v) => (typeof v === 'string' ? (v.startsWith('eyJ') ? v : null) : v && typeof v === 'object' ? Object.values(v).map(procurar).find(Boolean) : null);
    let token = null;
    for (const k of Object.keys(localStorage)) { let v = localStorage.getItem(k); try { v = JSON.parse(v); } catch { /* texto puro */ } token = token || procurar(v); }
    const corpo = new FormData();
    corpo.append('arquivo', new Blob([new Uint8Array(bytes)], { type: tipo }), nome);
    const r = await fetch(url.split('?')[0], { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: corpo });
    return { status: r.status, texto: await r.text() };
  }, { url, nome, tipo, bytes: [...bytes] });

  await test.step('a API recusa um GIF renomeado para .jpg', async () => {
    const r = await enviarNaApi('falso.jpg', 'image/jpeg', readFileSync(fixture('falso.jpg')));
    expect(r.status).toBe(422);
    expect(r.texto).toContain('Formato de foto não aceito');
  });

  await test.step('a API recusa arquivo de 2,1 MB (gerado agora)', async () => {
    const r = await enviarNaApi('grande.jpg', 'image/jpeg', Buffer.alloc(Math.round(2.1 * 1024 * 1024), 1));
    expect(r.status).toBe(422);
    expect(r.texto).toContain('no máximo 2 MB');
  });

  await test.step('a tela recusa um arquivo que não é imagem e a foto anterior continua', async () => {
    await editar();
    await escolher({ name: 'grande.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(Math.round(2.1 * 1024 * 1024), 1) });
    await expect(page.getByRole('alert')).toContainText('Não foi possível ler essa imagem');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(fotoDoCard()).toHaveAttribute('src', url);
  });

  await test.step('substitui por JPG e depois por WebP: a URL muda (?v=)', async () => {
    for (const arq of ['tecido.jpg', 'tecido.webp']) {
      const antes = await fotoDoCard().getAttribute('src');
      await editar();
      await escolher(fixture(arq));
      await salvar();
      await expect.poll(() => fotoDoCard().getAttribute('src')).not.toBe(antes);
      await expect.poll(() => fotoDoCard().evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
    }
  });

  await test.step('remove a foto: o card volta à trama e o GET passa a responder 404', async () => {
    await editar();
    await page.getByRole('button', { name: 'Remover foto' }).click();
    await salvar();
    await expect(card().getByRole('img', { name: `${tecido}: sem foto` })).toBeVisible();
    const sem = await page.context().browser().newContext();
    expect((await sem.request.get(url.split('?')[0])).status()).toBe(404);
    await sem.close();
  });
});
