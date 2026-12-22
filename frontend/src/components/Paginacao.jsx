import { ChevronLeft, ChevronRight } from 'lucide-react';

// Controle de páginas das listagens paginadas pela API. "pagina" começa em 0, como na API; a tela mostra a partir de 1.
// Sem itens não aparece nada: a tela já mostra a mensagem de lista vazia.
export default function Paginacao({ pagina, totalPaginas, totalItens, singular, plural, aoMudar }) {
  if (!totalItens) return null;
  const naPrimeira = pagina <= 0;
  const naUltima = pagina >= totalPaginas - 1;
  const estiloBotao = (desativado) => ({ ...styles.botao, ...(desativado ? styles.botaoDesativado : {}) });

  return (
    <nav aria-label="Paginação" style={styles.barra}>
      <span style={styles.total}>{totalItens} {totalItens === 1 ? singular : plural}</span>
      <div style={styles.controles}>
        <button type="button" onClick={() => aoMudar(pagina - 1)} disabled={naPrimeira} style={estiloBotao(naPrimeira)}>
          <ChevronLeft size={16} aria-hidden="true" />
          Anterior
        </button>
        <span aria-live="polite" style={styles.posicao}>Página {pagina + 1} de {totalPaginas}</span>
        <button type="button" onClick={() => aoMudar(pagina + 1)} disabled={naUltima} style={estiloBotao(naUltima)}>
          Próxima
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

// No celular os dois blocos quebram em linhas (flex-wrap), sem rolagem horizontal.
const styles = {
  barra: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem 1rem', marginTop: '1rem' },
  total: { fontSize: '0.9375rem', color: 'var(--texto-suave)' },
  controles: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' },
  posicao: { fontSize: '0.9375rem', color: 'var(--texto)', whiteSpace: 'nowrap' },
  botao: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', minHeight: '44px', minWidth: '44px', padding: '0 0.875rem', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', color: 'var(--texto)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  botaoDesativado: { color: 'var(--texto-fraco)', cursor: 'default', opacity: 0.6 },
};
