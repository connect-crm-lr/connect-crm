import { useState } from 'react';
import { pagarPedido, cancelarPedido } from '../services/pedidos';
import { useConfirmacao } from './useConfirmacao';
import { formatarData, formatarDinheiro, formatarMetragem, formatarNumeroPedido } from '../utils/formatadores';

// Selo de status: bolinha + texto (DESIGN 5). Pago musgo, Em aberto ocre, Cancelado vinho.
// "cor" pinta a bolinha; "corTexto" pinta o texto (o ocre puro não tem contraste como texto: usa --ocre-texto).
const STATUS = {
  EM_ABERTO: { texto: 'Em aberto', cor: 'var(--ocre)', corTexto: 'var(--ocre-texto)' },
  PAGO: { texto: 'Pago', cor: 'var(--musgo)', corTexto: 'var(--musgo)' },
  CANCELADO: { texto: 'Cancelado', cor: 'var(--vinho)', corTexto: 'var(--vinho)' },
};
const FORMAS = { A_VISTA: 'À vista', CARTAO: 'Cartão', BOLETO: 'Boleto', CHEQUE: 'Cheque' };

// Aba Pedidos da ficha: histórico do cliente com Marcar como pago e Cancelar pedido (AGENTS 7.3).
// "pedidos" vem de GET /pedidos?clienteId, carregado pela ficha; "onAlterado" recarrega depois de pagar/cancelar.
export default function AbaPedidos({ pedidos, carregando, erroCarga, onAlterado }) {
  const [processandoId, setProcessandoId] = useState(null);
  const { confirmar, dialogo } = useConfirmacao();
  const [erro, setErro] = useState('');

  const executar = async (pedido, acao) => {
    if (processandoId) return; // evita duplo clique
    setProcessandoId(pedido.id);
    setErro('');
    try {
      await acao(pedido.id);
      await onAlterado();
    } catch (e) {
      setErro(e.message);
    } finally {
      setProcessandoId(null);
    }
  };

  const pagar = async (pedido) => {
    const confirmado = await confirmar({
      titulo: 'Marcar como pago',
      mensagem: `Marcar o pedido ${formatarNumeroPedido(pedido.id)} como pago?`,
    });
    if (!confirmado) return;
    executar(pedido, pagarPedido);
  };

  const cancelar = async (pedido) => {
    const confirmado = await confirmar({
      titulo: 'Cancelar pedido',
      mensagem: `Cancelar o pedido ${formatarNumeroPedido(pedido.id)}? A metragem volta ao estoque e o cancelamento é definitivo.`,
      destrutivo: true,
    });
    if (!confirmado) return;
    executar(pedido, cancelarPedido);
  };

  // Mais recentes primeiro.
  const ordenados = [...pedidos].sort((a, b) => b.dataPedido.localeCompare(a.dataPedido) || b.id - a.id);

  return (
    <div>
      {dialogo}
      {(erro || erroCarga) && <p role="alert" style={styles.erro}>{erro || erroCarga}</p>}
      {carregando && <p style={styles.placeholder}>Carregando pedidos...</p>}
      {!carregando && !erroCarga && ordenados.length === 0 && <p style={styles.placeholder}>Nenhum pedido registrado.</p>}

      <div style={styles.lista}>
        {ordenados.map((p) => {
          const st = STATUS[p.status] ?? { texto: p.status, cor: 'var(--texto-suave)', corTexto: 'var(--texto-suave)' };
          const ocupado = processandoId === p.id;
          return (
            <div key={p.id} style={{ ...styles.item, opacity: p.status === 'CANCELADO' ? 0.7 : 1 }}>
              <div style={styles.topo}>
                <span style={styles.numero}>{formatarNumeroPedido(p.id)}</span>
                <span style={{ ...styles.selo, color: st.corTexto }}>
                  <span aria-hidden="true" style={{ ...styles.bolinha, backgroundColor: st.cor }} />
                  {st.texto}
                </span>
              </div>
              <p style={styles.meta}>
                {formatarData(p.dataPedido)} · {FORMAS[p.formaPagamento] ?? p.formaPagamento} · {formatarDinheiro(p.total)}
              </p>
              <ul style={styles.itens}>
                {p.itens.map((i) => (
                  <li key={i.id}>
                    {i.tecido} ({i.descricaoCor}) — {formatarMetragem(i.metragem)} × {formatarDinheiro(i.precoMetro)}
                  </li>
                ))}
              </ul>
              {p.status === 'EM_ABERTO' && (
                <div style={styles.acoes}>
                  <button style={styles.btnPagar} disabled={ocupado} onClick={() => pagar(p)}>
                    {ocupado ? 'Aguarde...' : 'Marcar como pago'}
                  </button>
                  <button style={styles.btnCancelar} disabled={ocupado} onClick={() => cancelar(p)}>Cancelar pedido</button>
                </div>
              )}
              {p.status === 'PAGO' && (
                <div style={styles.acoes}>
                  <button style={styles.btnCancelar} disabled={ocupado} onClick={() => cancelar(p)}>Cancelar pedido</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  placeholder: { fontSize: '0.9375rem', color: 'var(--texto-fraco)' },
  erro: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', margin: '0 0 1rem 0' },
  lista: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  item: { border: '1px solid var(--borda)', borderRadius: 'var(--raio)', backgroundColor: 'var(--campo)', padding: '0.75rem 0.875rem' },
  topo: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' },
  numero: { fontSize: '0.9375rem', fontWeight: '600', color: 'var(--texto)' },
  selo: { display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: '600' },
  bolinha: { width: '8px', height: '8px', borderRadius: '50%' },
  meta: { fontSize: '0.8125rem', color: 'var(--texto-suave)', margin: '0 0 0.5rem 0' },
  itens: { fontSize: '0.875rem', color: 'var(--texto)', margin: 0, paddingLeft: '1.1rem' },
  acoes: { display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' },
  btnPagar: { minHeight: '40px', backgroundColor: 'var(--musgo)', color: 'white', border: 'none', padding: '0 1rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  btnCancelar: { minHeight: '40px', backgroundColor: 'transparent', color: 'var(--vinho)', border: '1px solid var(--vinho)', padding: '0 1rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
};
