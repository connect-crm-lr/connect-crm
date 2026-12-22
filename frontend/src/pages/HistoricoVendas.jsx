import { useEffect, useState } from 'react';
import { FileText, Calendar, RefreshCw, Search } from 'lucide-react';
import Paginacao from '../components/Paginacao';
import { chamarApi } from '../services/api';
import { listarPedidosPagina } from '../services/pedidos';
import './HistoricoVendas.css';

// Histórico de vendas (RF-022): consulta os pedidos por período e status e mostra o total do período.
// Os dados vêm da API: GET /pedidos/pagina (lista, uma página por vez, com a busca por cliente ou número)
// e GET /pedidos/total?inicio&fim&status.
// O total não inclui pedido CANCELADO (regra 6.2); o pedido cancelado aparece na lista, com o status.

const STATUS = {
  EM_ABERTO: 'Em aberto',
  PAGO: 'Pago',
  CANCELADO: 'Cancelado',
};

// Cores do selo por status (DESIGN 3 e 5): bolinha e texto.
const SELOS = {
  EM_ABERTO: { bolinha: 'var(--ocre)', texto: 'var(--ocre-texto)' },
  PAGO: { bolinha: 'var(--musgo)', texto: 'var(--musgo)' },
  CANCELADO: { bolinha: 'var(--vinho)', texto: 'var(--vinho)' },
};

const FORMAS_PAGAMENTO = {
  A_VISTA: 'À vista',
  CARTAO: 'Cartão',
  BOLETO: 'Boleto',
  CHEQUE: 'Cheque',
};

const formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatoMetragem = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

const dinheiro = (valor) => formatoMoeda.format(valor).split(String.fromCharCode(160)).join(' '); // o Intl separa "R$" do valor com espaço não separável (código 160); troca por espaço comum: "R$ 34,00"
const metros = (valor) => `${formatoMetragem.format(valor)} m`;

// "#P-0000": o número do pedido é o id, com zeros à esquerda.
const numeroPedido = (id) => `#P-${String(id).padStart(4, '0')}`;

// "2026-11-03T10:00:00" -> "03/11/2026". Quebra o texto em vez de usar Date, para o fuso do navegador não mudar o dia.
const dataBr = (dataHora) => {
  const [ano, mes, dia] = dataHora.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
};

const doisDigitos = (n) => String(n).padStart(2, '0');
// yyyy-MM-dd no fuso local (toISOString usaria UTC e poderia trocar o dia à noite).
const dataIso = (data) =>
  `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;

const contador = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

function periodoInicial() {
  const hoje = new Date();
  return {
    inicio: dataIso(new Date(hoje.getFullYear(), hoje.getMonth(), 1)),
    fim: dataIso(hoje),
  };
}

// Monta "?inicio=...&fim=...&status=..." só com os filtros preenchidos.
function montarFiltros({ inicio, fim, status }) {
  const params = new URLSearchParams();
  if (inicio) params.set('inicio', inicio);
  if (fim) params.set('fim', fim);
  if (status) params.set('status', status);
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}

const mensagemDeErro = (erro) =>
  erro.status ? erro.message : 'Não foi possível falar com o servidor. Verifique a conexão e tente de novo.';

export default function HistoricoVendas() {
  const [inicio, setInicio] = useState(() => periodoInicial().inicio);
  const [fim, setFim] = useState(() => periodoInicial().fim);
  const [status, setStatus] = useState('');
  // Busca por cliente ou número do pedido: o texto digitado vai para a API depois de uma pausa (buscaAplicada).
  const [busca, setBusca] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [pagina, setPagina] = useState(0); // começa em 0, como na API; mudar filtro ou busca volta para 0
  const [tentativa, setTentativa] = useState(0);
  // Resultado da última consulta, com a chave dos filtros a que pertence.
  const [resultado, setResultado] = useState(null);

  // Erro de validação aparece abaixo do campo; com o período inválido, nenhuma consulta é feita.
  const erroPeriodo = inicio && fim && inicio > fim ? 'A data inicial não pode ser depois da data final' : '';
  const filtros = montarFiltros({ inicio, fim, status });
  const chave = `${filtros}|${buscaAplicada}|${pagina}#${tentativa}`;

  useEffect(() => {
    if (busca.trim() === buscaAplicada) return undefined;
    const espera = setTimeout(() => {
      setBuscaAplicada(busca.trim());
      setPagina(0);
    }, 300);
    return () => clearTimeout(espera);
  }, [busca, buscaAplicada]);

  useEffect(() => {
    if (erroPeriodo) return undefined;
    let ativo = true;
    Promise.all([
      listarPedidosPagina({ status, inicio, fim, busca: buscaAplicada, pagina }),
      chamarApi(`/pedidos/total${filtros}`),
    ])
      .then(([lista, total]) => {
        if (!ativo) return;
        // A página pedida deixou de existir (a lista encolheu): vai para a última.
        if (pagina > 0 && pagina >= lista.totalPaginas) setPagina(Math.max(0, lista.totalPaginas - 1));
        else setResultado({ chave, lista, total });
      })
      .catch((erro) => {
        if (ativo) setResultado({ chave, erro: mensagemDeErro(erro) });
      });
    // Uma resposta antiga não pode sobrescrever a de filtros mais novos.
    return () => {
      ativo = false;
    };
  }, [filtros, chave, erroPeriodo, status, inicio, fim, buscaAplicada, pagina]);

  const atual = !erroPeriodo && resultado?.chave === chave ? resultado : null;
  const carregando = !erroPeriodo && !atual;
  const lista = atual?.lista;
  const pedidos = lista?.itens ?? [];

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Histórico de Vendas</h1>
        <p style={styles.subtitle}>Consulte os pedidos por período e status.</p>
      </div>

      {/* Filtros numa linha: busca (2fr), data inicial, data final e status. Em telas estreitas, duas colunas. */}
      <div className="hist-filtros" style={styles.toolbar}>
        <div style={styles.campo}>
          <label htmlFor="hist-busca" style={styles.label}>Buscar</label>
          <div style={styles.searchBox}>
            <Search size={16} color="var(--texto-fraco)" style={styles.searchIcon} />
            <input
              id="hist-busca"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por cliente ou N do pedido..."
              style={styles.searchInput}
            />
          </div>
        </div>

        <div style={styles.campo}>
          <label htmlFor="hist-inicio" style={styles.label}>Data inicial</label>
          <input
            id="hist-inicio"
            type="date"
            value={inicio}
            max={fim || undefined}
            onChange={(e) => { setInicio(e.target.value); setPagina(0); }}
            style={{ ...styles.input, ...(erroPeriodo ? styles.inputErro : {}) }}
            aria-invalid={erroPeriodo ? 'true' : 'false'}
            aria-describedby={erroPeriodo ? 'hist-erro-periodo' : undefined}
          />
          {erroPeriodo && (
            <span id="hist-erro-periodo" role="alert" style={styles.erroCampo}>{erroPeriodo}</span>
          )}
        </div>

        <div style={styles.campo}>
          <label htmlFor="hist-fim" style={styles.label}>Data final</label>
          <input
            id="hist-fim"
            type="date"
            value={fim}
            min={inicio || undefined}
            onChange={(e) => { setFim(e.target.value); setPagina(0); }}
            style={{ ...styles.input, ...(erroPeriodo ? styles.inputErro : {}) }}
            aria-invalid={erroPeriodo ? 'true' : 'false'}
          />
        </div>

        <div style={styles.campo}>
          <label htmlFor="hist-status" style={styles.label}>Status</label>
          <select
            id="hist-status"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPagina(0); }}
            style={styles.input}
          >
            <option value="">Todos</option>
            {Object.entries(STATUS).map(([valor, texto]) => (
              <option key={valor} value={valor}>{texto}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Resumo no padrão da faixa de números do Dashboard */}
      <section className="hist-resumo" style={styles.resumo} aria-label="Resumo do período">
        <div style={styles.resumoItem}>
          <span style={styles.resumoRotulo}>Total do período</span>
          <strong className="numero" style={styles.resumoValor}>
            {atual?.total ? dinheiro(atual.total.total) : '—'}
          </strong>
          {atual?.total && (
            <span style={styles.resumoNota}>{contador(atual.total.quantidadePedidos, 'pedido', 'pedidos')} no total</span>
          )}
          {/* O total vem da API, para o período e o status; a busca por cliente não o altera. */}
          <span style={styles.resumoNota}>Pedidos cancelados não entram no total. O total ignora a busca.</span>
        </div>
        <div style={styles.resumoItem}>
          <span style={styles.resumoRotulo}>Na lista</span>
          <strong className="numero" style={styles.resumoValor}>{lista ? contador(lista.totalItens, 'pedido', 'pedidos') : '—'}</strong>
        </div>
      </section>

      {atual?.erro && (
        <div role="alert" style={styles.erroBox}>
          <span>{atual.erro}</span>
          <button type="button" onClick={() => setTentativa((n) => n + 1)} style={styles.btnTentar}>
            <RefreshCw size={14} /> Tentar de novo
          </button>
        </div>
      )}

      <div className="cartoes-moldura" style={styles.tableCard}>
        <div style={styles.tableScroll}>
          <table className="tabela-cartoes tabela-historico" style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Pedido</th>
                <th style={styles.th}>Cliente</th>
                <th style={styles.th}>Data</th>
                <th className="hist-col-itens" style={styles.th}>Itens</th>
                <th style={styles.th}>Pagamento</th>
                <th style={{ ...styles.th, textAlign: 'right' }}>Total</th>
                <th style={styles.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => {
                const selo = SELOS[pedido.status] ?? SELOS.EM_ABERTO;
                return (
                  <tr key={pedido.id} className="hist-linha">
                    <td data-label="Pedido" style={styles.tdBold}>{numeroPedido(pedido.id)}</td>
                    <td data-label="Cliente" style={styles.td}>{pedido.cliente}</td>
                    <td data-label="Data" style={styles.td}>
                      <div style={styles.dataCelula}>
                        <Calendar size={14} color="var(--texto-suave)" />
                        <span className="numero">{dataBr(pedido.dataPedido)}</span>
                      </div>
                    </td>
                    <td data-label="Itens" className="hist-col-itens" style={styles.td}>
                      {pedido.itens.map((item) => (
                        <div key={item.id}>
                          {item.tecido} {item.descricaoCor} — {metros(item.metragem)}
                        </div>
                      ))}
                    </td>
                    <td data-label="Pagamento" style={styles.td}>{FORMAS_PAGAMENTO[pedido.formaPagamento] ?? pedido.formaPagamento}</td>
                    {/* Pedido cancelado continua com o valor original, mas apagado e riscado (não é venda válida). */}
                    <td
                      data-label="Total"
                      className="numero"
                      style={{ ...styles.tdBold, textAlign: 'right', ...(pedido.status === 'CANCELADO' ? styles.valorCancelado : {}) }}
                    >
                      {dinheiro(pedido.total)}
                    </td>
                    <td data-label="Status" style={styles.td}>
                      <span style={{ ...styles.selo, color: selo.texto }}>
                        <span aria-hidden="true" style={{ ...styles.bolinha, backgroundColor: selo.bolinha }} />
                        {STATUS[pedido.status] ?? pedido.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {carregando && <div style={styles.emptyState}><p>Carregando pedidos…</p></div>}

        {lista && lista.totalItens === 0 && !buscaAplicada && (
          <div style={styles.emptyState}>
            <FileText size={32} color="var(--texto-fraco)" />
            <p>Nenhum pedido encontrado para o período e o status selecionados.</p>
          </div>
        )}

        {lista && lista.totalItens === 0 && buscaAplicada && (
          <div style={styles.emptyState}>
            <FileText size={32} color="var(--texto-fraco)" />
            <p>Nenhum pedido encontrado para a busca.</p>
          </div>
        )}
      </div>

      <Paginacao
        pagina={pagina}
        totalPaginas={lista?.totalPaginas ?? 0}
        totalItens={lista?.totalItens ?? 0}
        singular="pedido"
        plural="pedidos"
        aoMudar={setPagina}
      />
    </div>
  );
}

// Estilos in-line (cores só por tokens do index.css)
const styles = {
  container: { paddingBottom: '3rem' },
  header: { marginBottom: '1.5rem' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: 'clamp(30px, 3vw, 38px)', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.1 },
  subtitle: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },
  toolbar: { marginBottom: '1.5rem', alignItems: 'start' },
  campo: { display: 'flex', flexDirection: 'column', gap: '0.375rem', minWidth: 0 },
  label: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto)' },
  input: { minHeight: '42px', padding: '0.5rem 0.75rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', fontSize: '1rem', backgroundColor: 'var(--campo)', color: 'var(--texto)', boxSizing: 'border-box', width: '100%', fontFamily: 'inherit' },
  inputErro: { border: '1px solid var(--vinho)' },
  searchBox: { position: 'relative' },
  searchIcon: { position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' },
  searchInput: { width: '100%', minHeight: '42px', padding: '0.5rem 1rem 0.5rem 2.5rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', fontSize: '1rem', backgroundColor: 'var(--campo)', color: 'var(--texto)', boxSizing: 'border-box', fontFamily: 'inherit' },
  erroCampo: { fontSize: '0.8125rem', color: 'var(--vinho)' },

  resumo: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1px', backgroundColor: 'var(--borda)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)', overflow: 'hidden', marginBottom: '1.5rem' },
  resumoItem: { display: 'flex', flexDirection: 'column', gap: '0.25rem', backgroundColor: 'var(--papel)', padding: '1.125rem 1.25rem' },
  resumoRotulo: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto-suave)' },
  resumoValor: { fontSize: '1.75rem', fontWeight: '600', color: 'var(--indigo)', lineHeight: 1.2 },
  resumoNota: { fontSize: '0.8125rem', color: 'var(--texto-suave)' },
  erroBox: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem 1rem', backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', marginBottom: '1rem', fontSize: '0.9375rem' },
  btnTentar: { display: 'inline-flex', alignItems: 'center', gap: '0.375rem', minHeight: '40px', backgroundColor: 'var(--papel)', color: 'var(--vinho)', border: '1px solid var(--vinho)', padding: '0 0.875rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  tableCard: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)' },
  // Em telas menores a tabela rola na horizontal (AGENTS 7.2).
  tableScroll: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '860px' },
  th: { padding: '0.75rem 1rem', borderBottom: '1px solid var(--borda)', fontSize: '0.8125rem', fontWeight: '600', color: 'var(--texto-suave)', whiteSpace: 'nowrap' },
  td: { padding: '0.75rem 1rem', fontSize: '0.9375rem', color: 'var(--texto)', verticalAlign: 'top', borderBottom: '1px solid #ece4d6' },
  tdBold: { padding: '0.75rem 1rem', fontSize: '0.9375rem', color: 'var(--texto)', fontWeight: '600', verticalAlign: 'top', borderBottom: '1px solid #ece4d6', whiteSpace: 'nowrap' },
  valorCancelado: { color: 'var(--texto-fraco)', textDecoration: 'line-through' },
  dataCelula: { display: 'flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' },

  // Selo de status: bolinha + texto
  selo: { display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: '600', whiteSpace: 'nowrap' },
  bolinha: { width: '8px', height: '8px', borderRadius: '50%' },

  emptyState: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem', color: 'var(--texto-suave)', gap: '0.5rem' },
};
