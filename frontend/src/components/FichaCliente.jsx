import { useEffect, useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import AlertaPedidoEmAberto from './AlertaPedidoEmAberto';
import AbaInteracoes from './AbaInteracoes';
import AbaFollowUps from './AbaFollowUps';
import AbaPedidos from './AbaPedidos';
import { buscarCliente, desativarCliente, reativarCliente } from '../services/clientes';
import { listarPedidos } from '../services/pedidos';
import { useConfirmacao } from './useConfirmacao';
import { formatarDocumento, formatarTelefone } from '../utils/formatadores';

const ABAS = ['Dados', 'Interações', 'Follow-ups', 'Pedidos'];

// Resumo do banner "Pedido em aberto", calculado por consulta (regra 6.2): valor e quantidade dos EM_ABERTO;
// nº de compras e última compra consideram só os pedidos não cancelados.
function calcularResumo(pedidos) {
  const emAberto = pedidos.filter((p) => p.status === 'EM_ABERTO');
  if (emAberto.length === 0) return null;
  const compras = pedidos.filter((p) => p.status !== 'CANCELADO');
  const ultima = compras.map((p) => p.dataPedido).sort().at(-1);
  return {
    quantidade: emAberto.length,
    valorTotal: emAberto.reduce((soma, p) => soma + Number(p.total), 0),
    numeroCompras: compras.length,
    dataUltimaCompra: ultima,
  };
}

// A ficha lê o cliente da API ao abrir (o pai usa key={id} para recarregar ao trocar de cliente).
export default function FichaCliente({ idCliente, onClose, onEditar, onAlterado }) {
  const [abaAtiva, setAbaAtiva] = useState('Dados');
  const [cliente, setCliente] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [pedidos, setPedidos] = useState([]);
  const [carregandoPedidos, setCarregandoPedidos] = useState(true);
  const [erroPedidos, setErroPedidos] = useState('');
  const [modalInteracao, setModalInteracao] = useState(false);
  const { confirmar, dialogo } = useConfirmacao();

  useEffect(() => {
    let cancelado = false;
    buscarCliente(idCliente)
      .then((dados) => { if (!cancelado) setCliente(dados); })
      .catch((e) => { if (!cancelado) setErro(e.message); })
      .finally(() => { if (!cancelado) setCarregando(false); });
    listarPedidos({ idCliente })
      .then((dados) => { if (!cancelado) setPedidos(dados); })
      .catch((e) => { if (!cancelado) setErroPedidos(e.message); })
      .finally(() => { if (!cancelado) setCarregandoPedidos(false); });
    return () => { cancelado = true; };
  }, [idCliente]);

  // Depois de pagar ou cancelar: recarrega os pedidos (banner e aba) e avisa a lista de clientes.
  const recarregarPedidos = async () => {
    setPedidos(await listarPedidos({ idCliente }));
    onAlterado();
  };

  const handleWhatsApp = () => {
    // wa.me/<telefone> exatamente como gravado (já tem o DDI 55), sem acrescentar nada.
    const mensagem = encodeURIComponent(`Olá ${cliente.nome}, tudo bem?`);
    window.open(`https://wa.me/${cliente.telefone}?text=${mensagem}`, '_blank', 'noopener,noreferrer');
  };

  // Atalho do topo: vai para a aba Interações com o modal da própria aba já aberto.
  const abrirRegistroInteracao = () => {
    setAbaAtiva('Interações');
    setModalInteracao(true);
  };

  // Desativar pode ser recusado pela API (pedido em aberto ou negociação em andamento): mostra a mensagem dela.
  const alterarSituacao = async () => {
    if (cliente.ativo && !(await confirmar({
      titulo: 'Desativar cliente',
      mensagem: `Desativar o cliente ${cliente.nome}? Ele some das listagens e não poderá receber pedidos nem negociações até ser reativado.`,
      destrutivo: true,
    }))) {
      return;
    }
    setErro('');
    try {
      const atualizado = await (cliente.ativo ? desativarCliente(cliente.id) : reativarCliente(cliente.id));
      setCliente(atualizado);
      onAlterado();
    } catch (e) {
      setErro(e.message);
    }
  };

  return (
    <div className="ficha" style={styles.container}>
      {dialogo}
      {/* Botão de Fechar */}
      <button onClick={onClose} className="ficha-fechar" style={styles.closeBtn} title="Fechar Ficha" aria-label="Fechar ficha">
        <X size={20} color="var(--texto-suave)" />
      </button>

      {carregando && <p style={styles.placeholder}>Carregando ficha...</p>}
      {!carregando && !cliente && <p role="alert" style={styles.erro}>{erro}</p>}

      {cliente && (
        <>
          <AlertaPedidoEmAberto resumo={calcularResumo(pedidos)} />

          {/* Cabeçalho da Ficha */}
          <div className="ficha-cabecalho" style={styles.header}>
            <h2 className="ficha-nome" style={styles.nome}>{cliente.nome}</h2>
            <p style={styles.telefone}>{formatarTelefone(cliente.telefone)}</p>
            {!cliente.ativo && <span style={styles.inativoBadge}>Inativo</span>}
          </div>

          {/* Botões do topo: quebram de linha quando não cabem. Contato e registro só para cliente ativo. */}
          <div className="ficha-acoes" style={styles.acoes}>
            {cliente.ativo && (
              <button onClick={abrirRegistroInteracao} style={styles.btnPrimario}>Registrar interação</button>
            )}
            <button onClick={() => onEditar(cliente)} style={styles.btnSecundario}>Editar</button>
            {/* Igual à lista: cliente inativo não recebe contato por WhatsApp. */}
            {cliente.ativo && (
              <button onClick={handleWhatsApp} style={styles.btnSecundario}>
                <MessageSquare size={17} style={{ color: 'var(--zap)' }} />
                Enviar WhatsApp
              </button>
            )}
            <button onClick={alterarSituacao} style={cliente.ativo ? styles.btnPerigo : styles.btnSucesso}>
              {cliente.ativo ? 'Desativar' : 'Reativar'}
            </button>
          </div>
          {erro && <p role="alert" style={styles.erro}>{erro}</p>}

          {/* Navegação por Abas */}
          <div className="ficha-abas" style={styles.tabsContainer}>
            {ABAS.map((aba) => (
              <button
                key={aba}
                onClick={() => setAbaAtiva(aba)}
                style={{
                  ...styles.tabBtn,
                  ...(abaAtiva === aba ? styles.tabAtiva : {}),
                }}
              >
                {aba}
              </button>
            ))}
          </div>

          {/* Conteúdo das Abas */}
          <div style={styles.tabContent}>
            {abaAtiva === 'Dados' && (
              <div style={styles.gridDados}>
                <div style={styles.dadoItem}>
                  <span style={styles.dadoLabel}>E-mail</span>
                  <span style={styles.dadoValor}>{cliente.email || 'Não informado'}</span>
                </div>
                <div style={styles.dadoItem}>
                  <span style={styles.dadoLabel}>CPF/CNPJ</span>
                  <span style={styles.dadoValor}>{cliente.cpfCnpj ? formatarDocumento(cliente.cpfCnpj) : 'Não informado'}</span>
                </div>
                <div style={styles.dadoItem}>
                  <span style={styles.dadoLabel}>Cidade/UF</span>
                  <span style={styles.dadoValor}>
                    {[cliente.cidade, cliente.uf].filter(Boolean).join(' / ') || 'Não informado'}
                  </span>
                </div>
                <div style={styles.dadoItem}>
                  <span style={styles.dadoLabel}>Tags</span>
                  <div style={styles.tagsContainer}>
                    {cliente.tags.length === 0 && <span style={styles.dadoValor}>Nenhuma tag</span>}
                    {cliente.tags.map((tag) => (
                      <span key={tag.id} style={styles.tagBadge}>{tag.nome}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {abaAtiva === 'Interações' && (
              <AbaInteracoes
                idCliente={cliente.id}
                clienteAtivo={cliente.ativo}
                modalAberto={modalInteracao}
                onAbrirModal={() => setModalInteracao(true)}
                onFecharModal={() => setModalInteracao(false)}
              />
            )}
            {abaAtiva === 'Follow-ups' && <AbaFollowUps idCliente={cliente.id} />}
            {abaAtiva === 'Pedidos' && (
              <AbaPedidos
                pedidos={pedidos}
                carregando={carregandoPedidos}
                erroCarga={erroPedidos}
                onAlterado={recarregarPedidos}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Base dos botões do topo (DESIGN 5): altura 42 px, raio 3 px, peso 600.
const botao = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '42px', padding: '0 1rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' };

const styles = {
  container: {
    width: 'min(400px, 100%)',
    flex: 'none',
    backgroundColor: 'var(--papel)',
    borderLeft: '1px solid var(--borda)',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    height: '100%', // Para ocupar a altura da tela
    boxShadow: '-10px 0 24px -22px rgb(0 0 0 / 0.55)',
  },
  closeBtn: {
    position: 'absolute', top: '6px', right: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center',
    width: '40px', height: '40px', background: 'none', border: 'none', cursor: 'pointer',
  },
  header: { marginBottom: '1rem', paddingRight: '2rem' },
  nome: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', overflowWrap: 'anywhere' },
  telefone: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },
  inativoBadge: { display: 'inline-block', marginTop: '0.5rem', padding: '0.125rem 0.5rem', borderRadius: '2px', backgroundColor: 'var(--linho)', color: 'var(--texto-suave)', fontSize: '0.8125rem', fontWeight: '600' },
  acoes: { display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '1rem' },
  btnPrimario: { ...botao, backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: '1px solid var(--indigo)' },
  btnSecundario: { ...botao, backgroundColor: 'var(--papel)', color: 'var(--texto)', border: '1px solid var(--borda)' },
  btnPerigo: { ...botao, backgroundColor: 'transparent', color: 'var(--vinho)', border: '1px solid var(--vinho)' },
  btnSucesso: { ...botao, backgroundColor: 'var(--musgo)', color: 'white', border: '1px solid var(--musgo)' },
  erro: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', margin: '0 0 1rem 0' },
  tabsContainer: {
    display: 'flex', borderBottom: '1px solid var(--borda)', marginBottom: '1.25rem', gap: '1.25rem', overflowX: 'auto',
  },
  tabBtn: {
    background: 'none', borderTop: 0, borderLeft: 0, borderRight: 0, borderBottom: '2px solid transparent', padding: '0.625rem 0', minHeight: '40px', fontSize: '0.9375rem', color: 'var(--texto-suave)', cursor: 'pointer', fontWeight: '400', whiteSpace: 'nowrap',
  },
  tabAtiva: {
    color: 'var(--indigo)', borderBottom: '2px solid var(--indigo)', fontWeight: '600',
  },
  tabContent: { flex: 1 },
  gridDados: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  dadoItem: { display: 'flex', flexDirection: 'column', gap: '0.25rem' },
  dadoLabel: { fontSize: '0.875rem', color: 'var(--texto-suave)', fontWeight: '600' },
  dadoValor: { fontSize: '0.9375rem', color: 'var(--texto)', overflowWrap: 'anywhere' },
  tagsContainer: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  tagBadge: { backgroundColor: '#e9e2d4', color: '#4a453d', padding: '0.2rem 0.5rem', borderRadius: '2px', fontSize: '0.8125rem', fontWeight: '500' },
  placeholder: { fontSize: '0.9375rem', color: 'var(--texto-fraco)' }
};
