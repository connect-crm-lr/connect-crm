import { test, expect } from '@playwright/test';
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
