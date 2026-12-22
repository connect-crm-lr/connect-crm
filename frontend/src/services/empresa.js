import { API_URL, EVENTO_SESSAO_EXPIRADA, chamarApi } from './api';
import { lerSessao, limparSessao } from './sessao';

// Chamadas da API da empresa (/empresa). Há uma única empresa: sem cadastro, GET devolve todos os campos null.
export function buscarEmpresa() {
  return chamarApi('/empresa');
}

// O PUT troca todos os campos; só "nome" é obrigatório.
export function salvarEmpresa(dados) {
  return chamarApi('/empresa', { method: 'PUT', body: JSON.stringify(dados) });
}

// A logo vai em multipart no campo "arquivo"; a API devolve a empresa com "logoAtualizadaEm" novo.
export function enviarLogoEmpresa(arquivo) {
  const corpo = new FormData();
  corpo.append('arquivo', arquivo);
  return chamarApi('/empresa/logo', { method: 'POST', body: corpo });
}

export function removerLogoEmpresa() {
  return chamarApi('/empresa/logo', { method: 'DELETE' });
}

// GET /empresa/logo exige o token, que o <img> não envia: a imagem é buscada com fetch e vira um Blob,
// que a tela mostra por um endereço temporário (URL.createObjectURL).
export async function buscarLogoEmpresa() {
  const sessao = lerSessao();
  const resposta = await fetch(`${API_URL}/empresa/logo`, {
    headers: sessao ? { Authorization: `${sessao.tipo} ${sessao.token}` } : {},
  });
  if (resposta.status === 401) {
    limparSessao();
    window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
  }
  if (!resposta.ok) throw new Error('Não foi possível carregar a logo');
  return resposta.blob();
}
