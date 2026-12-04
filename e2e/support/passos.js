import { expect } from '@playwright/test';
import { EMAIL, SENHA, telefoneUnico } from './ambiente.js';

// Passos reutilizados pelos cenários. Os seletores usam papel, texto e rótulo (getByRole, getByText, getByLabel).
//
// Atenção: nos modais do sistema (Novo Cliente, Novo Tecido, Registrar entrada, Novo Pedido e Registrar interação)
// o <label> não está ligado ao campo (sem htmlFor/id), então getByLabel não encontra o campo. Por isso, só nesses
// formulários, o campo é localizado pelo texto do rótulo: o controle que vem logo depois dele. Veja e2e/README.md.
export function campo(pagina, rotulo) {
  return pagina
    .getByText(rotulo, { exact: true })
    .locator('xpath=following-sibling::*[self::input or self::select or self::textarea][1]')
    .first();
}

// Escolhe uma opção de <select> pelo texto (basta conter o texto), sem depender do valor interno.
export async function escolherOpcao(select, texto) {
  const opcao = select.getByRole('option', { name: texto }).first();
  await expect(opcao).toBeAttached();
  await select.selectOption(await opcao.getAttribute('value'));
}

export async function irPara(pagina, item) {
  await pagina.getByRole('link', { name: item, exact: true }).click();
}

// Landing page -> Entrar -> login com o usuário de desenvolvimento.
export async function entrarPelaLanding(pagina) {
  await pagina.goto('/');
  await pagina.getByRole('link', { name: 'Entrar', exact: true }).click();
  await expect(pagina).toHaveURL(/\/login$/);
  await pagina.getByLabel('E-mail').fill(EMAIL);
  await pagina.getByLabel('Senha', { exact: true }).fill(SENHA);
  await pagina.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(pagina).toHaveURL(/\/dashboard$/);
}

export async function cadastrarCliente(pagina, nome) {
  await irPara(pagina, 'Clientes');
  await pagina.getByRole('button', { name: 'Novo Cliente' }).click();
  await campo(pagina, 'Nome *').fill(nome);
  await campo(pagina, 'Telefone (WhatsApp) *').fill(telefoneUnico());
  await pagina.getByRole('button', { name: 'Salvar' }).click();
  await expect(pagina.getByRole('status')).toContainText('Cliente cadastrado com sucesso');
  // Depois de salvar, a ficha do cliente abre sozinha: o nome aparece na lista e no título da ficha.
  // Por isso a conferência é pela linha da lista (uma só), e não pelo texto solto.
  await expect(pagina.getByRole('row').filter({ hasText: nome })).toHaveCount(1);
}

export async function cadastrarTecido(pagina, nome, precoMetro) {
  await irPara(pagina, 'Catálogo');
  await pagina.getByRole('button', { name: 'Novo Tecido' }).click();
  await campo(pagina, 'Nome *').fill(nome);
  await campo(pagina, 'Preço por metro (R$) *').fill(precoMetro);
  await pagina.getByRole('button', { name: 'Salvar' }).click();
  await expect(pagina.getByRole('heading', { name: nome })).toBeVisible();
}

export async function registrarEntrada(pagina, { tecido, cor, codigo, metragem }) {
  await irPara(pagina, 'Estoque');
  await pagina.getByRole('button', { name: 'Registrar entrada', exact: true }).click();
  await escolherOpcao(campo(pagina, 'Tecido'), tecido);
  await campo(pagina, 'Cor *').fill(cor);
  await campo(pagina, 'Código').fill(codigo);
  await campo(pagina, 'Metragem (m)').fill(metragem);
  await pagina.getByRole('button', { name: 'Registrar', exact: true }).click();

  // Cor que ainda não existe para o tecido: o sistema pede confirmação antes de gravar. A caixa só aparece
  // depois que o Estoque carrega as linhas, então o teste espera por ela ou pelo aviso de sucesso.
  const confirmacao = pagina.getByRole('alertdialog');
  const aviso = pagina.getByRole('status');
  await expect(confirmacao.or(aviso)).toBeVisible();
  if (await confirmacao.isVisible()) {
    await confirmacao.getByRole('button', { name: 'Criar cor nova' }).click();
  }
  await expect(aviso).toBeVisible();
}

// Linha da tabela do Estoque do tecido do teste (cada tecido do teste tem uma linha só).
export function linhaDoEstoque(pagina, tecido) {
  return pagina.getByRole('row').filter({ hasText: tecido });
}

export async function criarPedido(pagina, { cliente, tecido, metragem }) {
  await irPara(pagina, 'Novo Pedido');
  await escolherOpcao(campo(pagina, 'Selecione o cliente *'), cliente);
  await escolherOpcao(campo(pagina, 'Tecido e cor'), tecido);
  await campo(pagina, 'Metragem (m)').fill(metragem);
  await pagina.getByRole('button', { name: 'Adicionar Tecido' }).click();
  await pagina.getByRole('button', { name: 'Finalizar e Criar Pedido' }).click();
}

// Clientes -> busca pelo nome -> Ver ficha.
export async function abrirFicha(pagina, nome) {
  await irPara(pagina, 'Clientes');
  await pagina.getByPlaceholder('Buscar por nome...').fill(nome);
  await pagina.getByRole('row').filter({ hasText: nome }).getByRole('button', { name: 'Ver ficha' }).click();
  await expect(pagina.getByRole('heading', { name: nome, level: 2 })).toBeVisible();
}
