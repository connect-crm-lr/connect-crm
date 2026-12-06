import { useCallback, useEffect, useState } from 'react';
import { buscarDashboard, concluirPendencia } from '../services/dashboard';

// Etapas do funil na ordem do enum (AGENTS 5.3), com o texto de exibição e a cor de cada etapa (DESIGN 7.5).
const ETAPAS = [
  { chave: 'PRIMEIRO_CONTATO', texto: 'Primeiro contato', cor: 'var(--cinza-etapa)' },
  { chave: 'MOSTRUARIO_ENVIADO', texto: 'Mostruário enviado', cor: 'var(--indigo-3)' },
  { chave: 'AGUARDANDO_RESPOSTA', texto: 'Aguardando resposta', cor: 'var(--ocre)' },
  { chave: 'FECHADA', texto: 'Fechada', cor: 'var(--musgo)' },
  { chave: 'PERDIDA', texto: 'Perdida', cor: 'var(--vinho)' },
];

const plural = (n, singular, pluralTexto) => `${n} ${n === 1 ? singular : pluralTexto}`;
const formatarDinheiro = (valor) => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const formatarMetragem = (valor) =>
  `${Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} m`;

// 'AAAA-MM-DD' -> 'dd/mm/aaaa', sem Date (o fuso não pode mudar o dia).
function formatarData(dataIso) {
  const [ano, mes, dia] = String(dataIso).slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

// Data de hoje (AAAA-MM-DD) no fuso local.
function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const primeiraMaiuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

export default function Dashboard() {
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [concluindoId, setConcluindoId] = useState(null);
  const [erroPendencia, setErroPendencia] = useState('');

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setDados(await buscarDashboard());
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;
    buscarDashboard()
      .then((resposta) => { if (!cancelado) setDados(resposta); })
      .catch((e) => { if (!cancelado) setErro(e.message); })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, []);

  // Concluir uma pendência: ignora cliques enquanto uma conclusão está em andamento e recarrega o painel.
  const concluir = async (pendencia) => {
    if (concluindoId) return;
    setConcluindoId(pendencia.id);
    setErroPendencia('');
    try {
      await concluirPendencia(pendencia.id);
      await carregar();
    } catch (e) {
      setErroPendencia(e.message);
    } finally {
      setConcluindoId(null);
    }
  };

  const agora = new Date();
  const dataAtual = primeiraMaiuscula(
    agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  );
  const mesReferencia = primeiraMaiuscula(agora.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));

  const hoje = hojeLocal();
  const totalNegociacoes = dados
    ? ETAPAS.reduce((soma, e) => soma + Number(dados.negociacoesPorEtapa?.[e.chave] ?? 0), 0)
    : 0;
  // Só visual: a barra de cada etapa é proporcional à etapa com mais negociações.
  const maiorEtapa = dados
    ? Math.max(1, ...ETAPAS.map((e) => Number(dados.negociacoesPorEtapa?.[e.chave] ?? 0)))
    : 1;

  return (
    <div>
      <div style={styles.header}>
        <h1 style={styles.title}>Dashboard</h1>
        <p style={styles.date}>{dataAtual}</p>
      </div>

      {erro && <div role="alert" style={styles.alertError}>{erro}</div>}
      {carregando && <p style={styles.estado}>Carregando painel...</p>}

      {dados && (
        <div className="dash-corpo">
          {/* Faixa de números: Vendas do mês (pedidos cancelados ficam de fora), pedidos, pendências e estoque baixo */}
          <section className="dash-faixa" style={styles.faixa} aria-label="Resumo do mês">
            <div style={styles.celula}>
              <span style={styles.celulaRotulo}>Vendas do mês</span>
              <span className="numero" style={styles.celulaNumero}>{formatarDinheiro(dados.vendasMes)}</span>
              <span style={styles.celulaLegenda}>{mesReferencia}</span>
              {/* vendasMes = recebidoMes (pedidos pagos) + aReceberMes (pedidos em aberto); cancelados ficam fora */}
              <span style={{ ...styles.celulaLinha, color: 'var(--musgo)' }}>
                Recebido: <span className="numero">{formatarDinheiro(dados.recebidoMes)}</span>
              </span>
              <span style={{ ...styles.celulaLinha, color: 'var(--ocre-texto)' }}>
                A receber: <span className="numero">{formatarDinheiro(dados.aReceberMes)}</span>
              </span>
            </div>
            <div style={styles.celula}>
              <span style={styles.celulaRotulo}>Pedidos no mês</span>
              <span className="numero" style={styles.celulaNumero}>{dados.pedidosMes}</span>
              <span style={styles.celulaLegenda}>{dados.pedidosMes === 1 ? 'pedido' : 'pedidos'}</span>
            </div>
            <div style={styles.celula}>
              <span style={styles.celulaRotulo}>Pendências de hoje</span>
              <span className="numero" style={styles.celulaNumero}>{dados.pendenciasHoje.length}</span>
              <span style={styles.celulaLegenda}>de hoje ou atrasadas</span>
            </div>
            <div style={styles.celula}>
              <span style={styles.celulaRotulo}>Estoque baixo</span>
              <span className="numero" style={{ ...styles.celulaNumero, color: 'var(--vinho)' }}>{dados.estoqueBaixo.length}</span>
              <span style={styles.celulaLegenda}>com menos de 20 m</span>
            </div>
          </section>

          <div className="dash-colunas" style={styles.colunas}>
            {/* Pendências de Hoje (follow-ups de hoje ou atrasados, só de cliente ativo) */}
            <div className="dash-pendencias" style={{ ...styles.card, ...styles.colunaPendencias }}>
              <div style={styles.cardCabecalho}>
                <h2 style={styles.cardTitle}>Pendências de hoje</h2>
                {dados.pendenciasHoje.length > 0 && (
                  <span style={styles.cardLegenda}>{plural(dados.pendenciasHoje.length, 'pendência', 'pendências')}</span>
                )}
              </div>
              {erroPendencia && <p role="alert" style={styles.erroPendencia}>{erroPendencia}</p>}
              <div style={styles.lista}>
                {dados.pendenciasHoje.length === 0 && <p style={styles.estado}>Nenhuma pendência para hoje.</p>}
                {dados.pendenciasHoje.map((item) => {
                  const atrasada = item.dataPrevista < hoje;
                  return (
                    <div key={item.id} style={styles.pendenciaItem}>
                      <span
                        aria-hidden="true"
                        style={{ ...styles.bolinha, backgroundColor: atrasada ? 'var(--vinho)' : 'var(--indigo)' }}
                      />
                      <div style={styles.pendenciaTexto}>
                        <p style={styles.clienteName}>{item.cliente}</p>
                        <p style={styles.descricao}>{item.descricao}</p>
                        <p style={styles.dataPrevista}>
                          Previsto para <span className="numero">{formatarData(item.dataPrevista)}</span>
                          {atrasada && <span style={styles.atrasado}> · atrasado</span>}
                        </p>
                      </div>
                      <button
                        style={styles.btnConcluir}
                        disabled={concluindoId === item.id}
                        onClick={() => concluir(item)}
                      >
                        {concluindoId === item.id ? 'Concluindo...' : 'Concluir'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="dash-lateral" style={styles.colunaLateral}>
              {/* Negociações por Etapa (as 5 etapas, inclusive as zeradas) */}
              <div className="dash-negociacoes" style={styles.card}>
                <div style={styles.cardCabecalho}>
                  <h2 style={styles.cardTitle}>Negociações por etapa</h2>
                  <span style={styles.cardLegenda}>{plural(totalNegociacoes, 'negociação', 'negociações')}</span>
                </div>
                <div style={styles.lista}>
                  {ETAPAS.map((etapa) => {
                    const quantidade = Number(dados.negociacoesPorEtapa?.[etapa.chave] ?? 0);
                    return (
                      <div key={etapa.chave} style={styles.linhaEtapa}>
                        <span style={styles.etapaNome}>{etapa.texto}</span>
                        <span style={styles.barraTrilho} aria-hidden="true">
                          <span
                            style={{ ...styles.barra, width: `${(quantidade / maiorEtapa) * 100}%`, backgroundColor: etapa.cor }}
                          />
                        </span>
                        <span className="numero" style={styles.count}>{quantidade}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tecidos com Estoque Baixo (menos de 20 m) */}
              <div className="dash-estoque" style={styles.card}>
                <div style={styles.cardCabecalho}>
                  <h2 style={styles.cardTitle}>Tecidos com estoque baixo</h2>
                  {dados.estoqueBaixo.length > 0 && (
                    <span style={styles.cardLegenda}>
                      {plural(dados.estoqueBaixo.length, 'linha de estoque', 'linhas de estoque')}
                    </span>
                  )}
                </div>
                <div style={styles.lista}>
                  {dados.estoqueBaixo.length === 0 && <p style={styles.estado}>Nenhum tecido com estoque baixo.</p>}
                  {dados.estoqueBaixo.map((item) => (
                    <div key={item.id} style={styles.estoqueItem}>
                      <div style={styles.estoqueTopo}>
                        <div>
                          <p style={styles.tecidoName}>{item.tecido}</p>
                          <p style={styles.corName}>{item.descricaoCor}</p>
                        </div>
                        <span className="numero" style={styles.metragem}>{formatarMetragem(item.metragem)}</span>
                      </div>
                      <span style={styles.barraTrilho} aria-hidden="true">
                        <span
                          style={{ ...styles.barra, width: `${Math.min(Number(item.metragem) / 20, 1) * 100}%`, backgroundColor: 'var(--vinho)' }}
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Estilos in-line (cores só por tokens do index.css)
const styles = {
  header: { marginBottom: '1.5rem' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: 'clamp(30px, 3vw, 38px)', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.1 },
  date: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },

  faixa: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1px', backgroundColor: 'var(--borda)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)', overflow: 'hidden', marginBottom: '1.5rem' },
  celula: { display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '1.125rem 1.25rem', backgroundColor: 'var(--papel)' },
  celulaRotulo: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto-suave)' },
  celulaNumero: { fontSize: '1.75rem', fontWeight: '600', color: 'var(--indigo)', lineHeight: 1.2 },
  celulaLinha: { fontSize: '0.9375rem', fontWeight: '600', lineHeight: 1.4 },
  celulaLegenda: { fontSize: '0.8125rem', color: 'var(--texto-suave)' },

  colunas: { display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'flex-start' },
  colunaPendencias: { flex: '1.2 1 420px', minWidth: 0 },
  colunaLateral: { flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1.5rem' },

  card: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)', padding: '1.25rem 1.5rem 1.5rem' },
  cardCabecalho: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.25rem 1rem', paddingBottom: '0.75rem', marginBottom: '1rem', borderBottom: '1px dashed var(--fio)' },
  cardTitle: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: 0 },
  cardLegenda: { fontSize: '0.8125rem', color: 'var(--texto-suave)' },
  lista: { display: 'flex', flexDirection: 'column', gap: '1rem' },

  pendenciaItem: { display: 'flex', alignItems: 'flex-start', gap: '0.75rem', borderBottom: '1px dashed var(--fio)', paddingBottom: '1rem' },
  bolinha: { flex: 'none', width: '10px', height: '10px', borderRadius: '50%', marginTop: '0.4rem' },
  pendenciaTexto: { flex: 1, minWidth: 0 },
  clienteName: { fontSize: '1rem', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.125rem 0' },
  descricao: { fontSize: '0.9375rem', color: 'var(--texto)', margin: 0 },
  dataPrevista: { fontSize: '0.8125rem', color: 'var(--texto-suave)', margin: '0.25rem 0 0 0' },
  atrasado: { color: 'var(--vinho)', fontWeight: '600' },
  btnConcluir: { flex: 'none', minHeight: '40px', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', color: 'var(--texto)', padding: '0 1rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' },

  linhaEtapa: { display: 'grid', gridTemplateColumns: 'minmax(0, 9.5rem) minmax(0, 1fr) 2rem', alignItems: 'center', gap: '0.75rem' },
  etapaNome: { fontSize: '0.9375rem', color: 'var(--texto)' },
  barraTrilho: { display: 'block', height: '8px', backgroundColor: 'var(--linho)', borderRadius: '2px', overflow: 'hidden' },
  barra: { display: 'block', height: '100%', borderRadius: '2px' },
  count: { fontSize: '1rem', fontWeight: '600', color: 'var(--texto)', textAlign: 'right' },

  estoqueItem: { display: 'flex', flexDirection: 'column', gap: '0.5rem', borderBottom: '1px dashed var(--fio)', paddingBottom: '1rem' },
  estoqueTopo: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' },
  tecidoName: { fontSize: '1rem', fontWeight: '600', color: 'var(--texto)', margin: 0 },
  corName: { fontSize: '0.875rem', color: 'var(--texto-suave)', margin: '0.125rem 0 0 0' },
  metragem: { fontSize: '1.125rem', fontWeight: '600', color: 'var(--vinho)', whiteSpace: 'nowrap' },

  estado: { fontSize: '0.9375rem', color: 'var(--texto-fraco)', margin: 0 },
  erroPendencia: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', margin: '0 0 1rem 0' },
  alertError: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },
};
