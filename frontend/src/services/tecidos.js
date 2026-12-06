import { API_URL, chamarApi } from './api';

// Chamadas da API de catálogo (/tecidos). Não existe DELETE: "excluir" desativa (AGENTS 6.5).
export function listarTecidos({ busca, incluirInativos = false } = {}) {
  const params = new URLSearchParams();
  if (busca) params.set('busca', busca);
  if (incluirInativos) params.set('inativos', 'true');
  const query = params.toString();
  return chamarApi(`/tecidos${query ? `?${query}` : ''}`);
}

export function criarTecido(dados) {
  return chamarApi('/tecidos', { method: 'POST', body: JSON.stringify(dados) });
}

export function atualizarTecido(id, dados) {
  return chamarApi(`/tecidos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function desativarTecido(id) {
  return chamarApi(`/tecidos/${id}/desativar`, { method: 'PATCH' });
}

export function reativarTecido(id) {
  return chamarApi(`/tecidos/${id}/reativar`, { method: 'PATCH' });
}

// Foto enviada: o arquivo vai em multipart no campo "arquivo"; a API devolve o tecido com "fotoAtualizadaEm".
export function enviarFotoTecido(id, arquivo) {
  const corpo = new FormData();
  corpo.append('arquivo', arquivo, 'foto.jpg');
  return chamarApi(`/tecidos/${id}/foto`, { method: 'POST', body: corpo });
}

export function removerFotoTecido(id) {
  return chamarApi(`/tecidos/${id}/foto`, { method: 'DELETE' });
}

// GET /tecidos/{id}/foto é público (serve para <img>). "v" muda quando a foto muda, para o navegador não mostrar a antiga.
// Retorna null se o tecido não tem foto enviada.
export function urlFotoTecido(t) {
  return t.fotoAtualizadaEm ? `${API_URL}/tecidos/${t.id}/foto?v=${encodeURIComponent(t.fotoAtualizadaEm)}` : null;
}
