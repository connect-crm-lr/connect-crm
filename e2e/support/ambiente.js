// Credenciais do teste, sempre por variável de ambiente (nunca no código).
// E-mail: o do usuário inicial da migration V2 (não é segredo). Senha: veja o comentário no topo de
// backend/src/main/resources/db/migration/V2__seed_inicial.sql e passe em E2E_SENHA.
export const EMAIL = process.env.E2E_EMAIL ?? 'revendedor@lrrepresentacoes.com.br';
export const SENHA = process.env.E2E_SENHA ?? '';

export function exigirSenha() {
  if (!SENHA) {
    throw new Error(
      'Defina a variável de ambiente E2E_SENHA com a senha do usuário de desenvolvimento (veja e2e/README.md).',
    );
  }
}

// Sufixo único por execução (data e hora + 3 dígitos), para os dados do teste nunca colidirem
// com os dados de demonstração nem com outra execução.
export function sufixoUnico() {
  const d = new Date();
  const dois = (n) => String(n).padStart(2, '0');
  const data = `${d.getFullYear()}${dois(d.getMonth() + 1)}${dois(d.getDate())}`;
  const hora = `${dois(d.getHours())}${dois(d.getMinutes())}${dois(d.getSeconds())}`;
  return `${data}-${hora}-${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;
}

// Telefone de celular de GO (11 dígitos), diferente a cada execução.
export function telefoneUnico() {
  return `629${String(Date.now()).slice(-8)}`;
}
