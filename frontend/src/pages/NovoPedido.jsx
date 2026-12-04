import { useEffect, useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Trash2, CheckCircle } from 'lucide-react';
import { listarClientes } from '../services/clientes';
import {
  criarPedido,
  listarEstoqueParaPedido,
  listarTecidosParaPedido,
} from '../services/pedidos';
import { formatarDinheiro, formatarMetragem, formatarNumeroPedido } from '../utils/formatadores';
import './NovoPedido.css';

const FORMAS = [
  { valor: 'A_VISTA', texto: 'À vista' },
  { valor: 'CARTAO', texto: 'Cartão' },
  { valor: 'BOLETO', texto: 'Boleto' },
  { valor: 'CHEQUE', texto: 'Cheque' },
];

const arredondar = (n) => Math.round(n * 100) / 100;

export default function NovoPedido() {
  const location = useLocation();

  // Vindo de uma negociação FECHADA (Funil): o cliente já vem definido e o pedido fica ligado à negociação.
  const idClienteDoFunil = location.state?.idCliente ? String(location.state.idCliente) : '';
  const nomeClienteDoFunil = location.state?.clientePreSelecionado || '';
  const idNegociacao = location.state?.idNegociacao ?? null;

  const [clientes, setClientes] = useState([]);
  const [estoque, setEstoque] = useState([]);
  const [precos, setPrecos] = useState({}); // idTecido -> precoMetro
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');

  const [idCliente, setIdCliente] = useState(idClienteDoFunil);
  const [formaPagamento, setFormaPagamento] = useState('A_VISTA');
  const [pagoNoAto, setPagoNoAto] = useState(false);
  const [itens, setItens] = useState([]); // { idEstoque, metragem }
  const [linhaSel, setLinhaSel] = useState('');
  const [metragemSel, setMetragemSel] = useState('');

  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState('');

  useEffect(() => {
    let cancelado = false;
    Promise.all([listarClientes(), listarEstoqueParaPedido(), listarTecidosParaPedido()])
      .then(([listaClientes, linhas, tecidos]) => {
        if (cancelado) return;
        setClientes(listaClientes);
        setEstoque(linhas);
        setPrecos(Object.fromEntries(tecidos.map((t) => [t.id, t.precoMetro])));
        // Compatibilidade com o Funil, que ainda manda só o nome do cliente.
        if (!idClienteDoFunil && nomeClienteDoFunil) {
          const achado = listaClientes.find((c) => c.nome === nomeClienteDoFunil);
          if (achado) setIdCliente(String(achado.id));
        }
      })
      .catch((e) => { if (!cancelado) setErroCarga(e.message); })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, [idClienteDoFunil, nomeClienteDoFunil]);

  const linhaPorId = (id) => estoque.find((l) => l.id === id);
  const precoDaLinha = (linha) => Number(precos[linha?.idTecido] ?? 0);

  const limparErro = (campo) => setErros((atual) => ({ ...atual, [campo]: undefined }));

  // Cada tecido + cor aparece uma vez por pedido: se já está na lista, soma a metragem na linha existente (regra 6.2).
  const adicionarItem = () => {
    const novosErros = {};
    if (!linhaSel) novosErros.linha = 'Selecione o tecido e a cor';
    if (metragemSel === '' || Number(metragemSel) <= 0) novosErros.metragemSel = 'A metragem deve ser maior que zero';
    if (Object.keys(novosErros).length > 0) {
      setErros((atual) => ({ ...atual, ...novosErros }));
      return;
    }
    const id = Number(linhaSel);
    const metragem = Number(metragemSel);
    setItens((atual) => (atual.some((i) => i.idEstoque === id)
      ? atual.map((i) => (i.idEstoque === id ? { ...i, metragem: arredondar(i.metragem + metragem) } : i))
      : [...atual, { idEstoque: id, metragem }]));
    setLinhaSel('');
    setMetragemSel('');
    setErros((atual) => ({ ...atual, linha: undefined, metragemSel: undefined, itens: undefined }));
    setErroGeral(''); // a lista mudou: o erro da última tentativa (ex.: estoque insuficiente) já não vale
  };

  // Corrigir a metragem tira o erro daquela linha e o erro geral da última tentativa
  // (ex.: "Estoque insuficiente"), para a tela não parecer bloqueada depois da correção.
  const alterarMetragem = (idEstoque, valor) => {
    const indice = itens.findIndex((i) => i.idEstoque === idEstoque);
    setItens(itens.map((i) => (i.idEstoque === idEstoque ? { ...i, metragem: valor } : i)));
    setErros((atual) => ({ ...atual, itens: undefined, [`item${indice}`]: undefined }));
    setErroGeral('');
  };

  const removerItem = (idEstoque) => {
    setItens(itens.filter((i) => i.idEstoque !== idEstoque));
    setErroGeral('');
  };

  // Prévia do total: metragem × preço do tecido. O valor oficial é calculado e gravado pelo back ao confirmar.
  const valorTotal = itens.reduce(
    (soma, i) => soma + Number(i.metragem || 0) * precoDaLinha(linhaPorId(i.idEstoque)),
    0,
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroGeral('');
    setSucesso('');

    const novosErros = {};
    if (!idCliente) novosErros.cliente = 'Selecione o cliente';
    if (itens.length === 0) novosErros.itens = 'O pedido precisa de pelo menos um item';
    itens.forEach((i, idx) => {
      if (!(Number(i.metragem) > 0)) novosErros[`item${idx}`] = 'A metragem deve ser maior que zero';
    });
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    setEnviando(true);
    try {
      const pedido = await criarPedido({
        idCliente: Number(idCliente),
        idNegociacao,
        formaPagamento,
        pagoNoAto,
        itens: itens.map((i) => ({ idEstoque: i.idEstoque, metragem: Number(i.metragem) })),
      });
      setSucesso(`Pedido ${formatarNumeroPedido(pedido.id)} criado: ${formatarDinheiro(pedido.total)} — ${pedido.status === 'PAGO' ? 'Pago' : 'Em aberto'}.`);
      setItens([]);
      setPagoNoAto(false);
      setErros({});
      await atualizarEstoque();
    } catch (err) {
      // "campos" da API: cada erro de validação vai abaixo do campo correspondente.
      const campos = err.detalhes?.campos ?? [];
      if (campos.length > 0) {
        const mapa = {};
        const semLugar = []; // campo que não existe na tela (ex.: idNegociacao): não pode falhar em silêncio
        campos.forEach((c) => {
          const item = /^itens\[(\d+)\]/.exec(c.campo);
          if (item) mapa[`item${item[1]}`] = c.mensagem;
          else if (c.campo === 'idCliente') mapa.cliente = c.mensagem;
          else if (c.campo === 'itens' || c.campo === 'formaPagamento') mapa[c.campo] = c.mensagem;
          else semLugar.push(c.mensagem);
        });
        setErros(mapa);
        if (semLugar.length > 0) setErroGeral(semLugar.join(' '));
      } else {
        // Ex.: "Estoque insuficiente: Linho Bege 102 tem 18 m" — mensagem do back.
        setErroGeral(err.message);
      }
    } finally {
      setEnviando(false);
    }
  };

  // O saldo mudou: recarrega as linhas de estoque. Nunca lança: se este GET falhar, o pedido já foi criado
  // e não deve aparecer erro; a lista só fica desatualizada até a próxima abertura da tela.
  const atualizarEstoque = async () => {
    try {
      setEstoque(await listarEstoqueParaPedido());
    } catch {
      // ignorado de propósito
    }
  };

  // Cada rótulo é ligado ao campo por htmlFor + id; o id vem do useId, então não repete se dois formulários existirem juntos.
  const idForm = useId();
  const idCampo = (nome) => `${idForm}-${nome}`;
  // Atributos do campo: id, aria-invalid e aria-describedby apontando para a mensagem de erro (quando há).
  const ligacao = (nome) => ({
    id: idCampo(nome),
    'aria-invalid': Boolean(erros[nome]),
    'aria-describedby': erros[nome] ? idCampo(`${nome}-erro`) : undefined,
  });

  const campoErro = (nome) => erros[nome] && <p id={idCampo(`${nome}-erro`)} role="alert" style={styles.fieldError}>{erros[nome]}</p>;

  // Só para exibir no Resumo: o cliente escolhido e a forma de pagamento escolhida.
  const clienteEscolhido = clientes.find((c) => String(c.id) === String(idCliente));
  const formaEscolhida = FORMAS.find((f) => f.valor === formaPagamento);

  return (
    <div className="novo-pedido-pagina" style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>Novo Pedido</h1>
        <p style={styles.subtitle}>Preencha os dados para registrar uma nova venda</p>
      </div>

      {erroCarga && <div role="alert" style={styles.alertError}>{erroCarga}</div>}
      {carregando && <p style={styles.subtitle}>Carregando dados...</p>}
      {sucesso && <div role="status" style={styles.alertOk}>{sucesso}</div>}

      <form onSubmit={handleSubmit} noValidate className="novo-pedido-grade">

        {/* Passos 1 a 3, à esquerda; no celular e no tablet o Resumo desce para depois deles */}
        <div style={styles.passos}>

          {/* Cliente */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}><span style={styles.passoNumero}>1</span>Cliente</h2>
            <div style={styles.inputGroup}>
              <label htmlFor={idCampo('cliente')} style={styles.label}>Selecione o cliente *</label>
              <select
                id={idCampo('cliente')}
                aria-invalid={Boolean(erros.cliente || erros.idCliente)}
                aria-describedby={[erros.cliente && idCampo('cliente-erro'), erros.idCliente && idCampo('idCliente-erro')].filter(Boolean).join(' ') || undefined}
                value={idCliente}
                onChange={(e) => { setIdCliente(e.target.value); limparErro('cliente'); }}
                disabled={Boolean(idNegociacao)}
                style={styles.input}
              >
                <option value="">-- Escolha um cliente --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
              {idNegociacao && <p style={styles.hint}>Pedido da negociação #{idNegociacao}: o cliente é o da negociação.</p>}
              {campoErro('cliente')}
              {campoErro('idCliente')}
            </div>
          </div>

          {/* Itens */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}><span style={styles.passoNumero}>2</span>Itens do pedido (tecidos)</h2>

            <div className="pedido-add" style={styles.addRow}>
              <div style={{ flex: '3 1 240px', minWidth: 0 }}>
                <label htmlFor={idCampo('linha')} style={styles.subLabel}>Tecido e cor</label>
                <select
                  {...ligacao('linha')}
                  value={linhaSel}
                  onChange={(e) => { setLinhaSel(e.target.value); limparErro('linha'); }}
                  style={styles.input}
                >
                  <option value="">Selecione o tecido e a cor</option>
                  {estoque.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.tecido} — {l.descricaoCor} ({formatarMetragem(l.metragem)} em estoque)
                    </option>
                  ))}
                </select>
                {campoErro('linha')}
              </div>
              <div style={{ flex: '1 1 110px', minWidth: 0 }}>
                <label htmlFor={idCampo('metragemSel')} style={styles.subLabel}>Metragem (m)</label>
                <input
                  {...ligacao('metragemSel')}
                  type="number" inputMode="decimal" step="0.01" placeholder="0,00" value={metragemSel}
                  onChange={(e) => { setMetragemSel(e.target.value); limparErro('metragemSel'); }}
                  style={styles.input}
                />
                {campoErro('metragemSel')}
              </div>
              <button type="button" onClick={adicionarItem} style={styles.btnAddItem}>
                <Plus size={17} /> Adicionar Tecido
              </button>
            </div>

            <div style={styles.itemsList}>
              {itens.length === 0 && <p style={styles.hint}>Nenhum tecido adicionado.</p>}
              {itens.map((item, idx) => {
                const linha = linhaPorId(item.idEstoque);
                const preco = precoDaLinha(linha);
                const subtotal = Number(item.metragem || 0) * preco;
                return (
                  <div key={item.idEstoque}>
                    <div style={styles.itemRow}>
                      <div style={{ flex: '3 1 180px', minWidth: 0 }}>
                        <span style={styles.itemNome}>{linha?.tecido}</span>
                        <span style={styles.itemCor}> — {linha?.descricaoCor}</span>
                      </div>
                      <div style={{ flex: '1 1 100px', minWidth: 0 }}>
                        <label htmlFor={idCampo(`item-${item.idEstoque}`)} style={styles.subLabel}>Metragem (m)</label>
                        <input
                          id={idCampo(`item-${item.idEstoque}`)}
                          aria-invalid={Boolean(erros[`item${idx}`])}
                          aria-describedby={erros[`item${idx}`] ? idCampo(`item${idx}-erro`) : undefined}
                          type="number" inputMode="decimal" step="0.01" value={item.metragem}
                          onChange={(e) => alterarMetragem(item.idEstoque, e.target.value)}
                          style={styles.input}
                        />
                      </div>
                      <div style={styles.itemValor}>
                        <span style={styles.subLabel}>Preço/m</span>
                        <span className="numero" style={styles.itemPreco}>{formatarDinheiro(preco)}</span>
                      </div>
                      <div style={styles.itemValor}>
                        <span style={styles.subLabel}>Subtotal</span>
                        <span className="numero" style={styles.subtotalText}>{formatarDinheiro(subtotal)}</span>
                      </div>
                      <button
                        type="button" onClick={() => removerItem(item.idEstoque)}
                        style={styles.btnRemove} aria-label={`Remover ${linha?.tecido ?? 'item'}`}
                      >
                        <Trash2 size={16} /> Remover
                      </button>
                    </div>
                    {campoErro(`item${idx}`)}
                  </div>
                );
              })}
            </div>
            {campoErro('itens')}
          </div>

          {/* Pagamento */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}><span style={styles.passoNumero}>3</span>Pagamento</h2>

            <div style={styles.inputGroup}>
              <label htmlFor={idCampo('formaPagamento')} style={styles.label}>Forma de pagamento *</label>
              <select
                {...ligacao('formaPagamento')}
                value={formaPagamento}
                onChange={(e) => { setFormaPagamento(e.target.value); limparErro('formaPagamento'); }}
                style={styles.input}
              >
                {FORMAS.map((f) => <option key={f.valor} value={f.valor}>{f.texto}</option>)}
              </select>
              {campoErro('formaPagamento')}
              <label style={styles.check}>
                <input type="checkbox" checked={pagoNoAto} onChange={(e) => setPagoNoAto(e.target.checked)} />
                Pago no ato
              </label>
            </div>
          </div>
        </div>

        {/* Resumo: fica fixo ao lado no computador (sticky) */}
        <aside className="novo-pedido-resumo" style={styles.resumo} aria-label="Resumo do pedido">
          <h2 style={styles.resumoTitulo}>Resumo</h2>
          <dl style={styles.resumoLista}>
            <div style={styles.resumoLinha}>
              <dt style={styles.resumoRotulo}>Cliente</dt>
              <dd style={styles.resumoValor}>{clienteEscolhido ? clienteEscolhido.nome : '—'}</dd>
            </div>
            <div style={styles.resumoLinha}>
              <dt style={styles.resumoRotulo}>Itens</dt>
              <dd className="numero" style={styles.resumoValor}>{itens.length}</dd>
            </div>
            <div style={styles.resumoLinha}>
              <dt style={styles.resumoRotulo}>Pagamento</dt>
              <dd style={styles.resumoValor}>{formaEscolhida?.texto}{pagoNoAto ? ' · pago no ato' : ''}</dd>
            </div>
          </dl>

          <div className="resumo-total" style={styles.totalBox}>
            <span style={styles.totalLabel}>Total do pedido</span>
            <span className="numero" style={styles.totalValue}>{formatarDinheiro(valorTotal)}</span>
          </div>

          {erroGeral && <div role="alert" className="resumo-erro" style={styles.alertError}>{erroGeral}</div>}

          <button type="submit" disabled={enviando || carregando} style={styles.btnSubmit}>
            <CheckCircle size={18} /> {enviando ? 'Criando...' : 'Finalizar e Criar Pedido'}
          </button>
        </aside>

      </form>
    </div>
  );
}

const styles = {
  container: { paddingBottom: '3rem' },
  header: { marginBottom: '1.5rem' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: 'clamp(30px, 3vw, 38px)', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.1 },
  subtitle: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },
  passos: { display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: 0 },
  card: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', padding: '1.25rem 1.5rem 1.5rem', boxShadow: 'var(--sombra-card)' },
  cardTitle: { display: 'flex', alignItems: 'center', gap: '0.75rem', fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: '0 0 1rem 0', paddingBottom: '0.75rem', borderBottom: '1px dashed var(--fio)' },
  passoNumero: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none', width: '28px', height: '28px', borderRadius: '50%', backgroundColor: 'var(--indigo)', color: 'var(--linho)', fontFamily: 'var(--fonte-texto)', fontSize: '0.9375rem', fontWeight: '600' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  label: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto)' },
  subLabel: { fontSize: '0.8125rem', fontWeight: '600', color: 'var(--texto-suave)', marginBottom: '0.25rem', display: 'block' },
  input: { minHeight: '42px', padding: '0.55rem 0.75rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', fontSize: '1rem', width: '100%', boxSizing: 'border-box', backgroundColor: 'var(--campo)', color: 'var(--texto)', fontFamily: 'inherit' },
  addRow: { display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap' },
  btnAddItem: { minHeight: '42px', backgroundColor: 'var(--papel)', color: 'var(--texto)', border: '1px solid var(--borda)', padding: '0 1rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '1.5rem', whiteSpace: 'nowrap' },
  itemsList: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  itemRow: { display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', backgroundColor: 'var(--campo)', padding: '0.875rem 1rem', borderRadius: 'var(--raio)', border: '1px solid var(--borda)' },
  itemNome: { fontSize: '1rem', fontWeight: '600', color: 'var(--texto)' },
  itemCor: { fontSize: '0.9375rem', color: 'var(--texto-suave)' },
  itemValor: { flex: '1 1 90px', minWidth: 0, textAlign: 'right' },
  itemPreco: { fontSize: '0.9375rem', color: 'var(--texto)' },
  subtotalText: { fontSize: '1rem', fontWeight: '600', color: 'var(--texto)' },
  btnRemove: { minHeight: '40px', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: 'var(--vinho)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer', padding: '0 0.5rem' },
  check: { display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9375rem', color: 'var(--texto)', minHeight: '40px' },

  resumo: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)', padding: '1.25rem 1.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 },
  resumoTitulo: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: 0, paddingBottom: '0.75rem', borderBottom: '1px dashed var(--fio)' },
  resumoLista: { display: 'flex', flexDirection: 'column', gap: '0.625rem', margin: 0 },
  resumoLinha: { display: 'flex', justifyContent: 'space-between', gap: '1rem' },
  resumoRotulo: { fontSize: '0.9375rem', color: 'var(--texto-suave)' },
  resumoValor: { margin: 0, fontSize: '0.9375rem', fontWeight: '600', color: 'var(--texto)', textAlign: 'right', overflowWrap: 'anywhere' },
  totalBox: { display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingTop: '1rem', borderTop: '1px dashed var(--fio)' },
  totalLabel: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto-suave)' },
  totalValue: { fontSize: '1.75rem', fontWeight: '600', color: 'var(--indigo)', lineHeight: 1.2 },
  btnSubmit: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '46px', backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: 'none', padding: '0 1.25rem', borderRadius: 'var(--raio-botao)', fontSize: '1rem', fontWeight: '600', cursor: 'pointer' },
  hint: { fontSize: '0.875rem', color: 'var(--texto-suave)', margin: 0 },
  fieldError: { color: 'var(--vinho)', fontSize: '0.8125rem', margin: '0.25rem 0 0 0' },
  alertError: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem' },
  alertOk: { backgroundColor: 'var(--musgo-fundo)', borderLeft: '3px solid var(--musgo)', color: 'var(--musgo)', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },
};
