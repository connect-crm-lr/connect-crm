import { useCallback, useEffect, useId, useState } from 'react';
import { Search, Plus, X } from 'lucide-react';
import { listarEstoque, registrarEntrada, listarTecidosAtivos } from '../services/estoque';
import { useConfirmacao } from '../components/useConfirmacao';

const formatarMetragem = (valor) =>
  `${Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} m`;

export default function Estoque() {
  const [searchTerm, setSearchTerm] = useState('');
  const [estoqueData, setEstoqueData] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setEstoqueData(await listarEstoque({ busca: searchTerm.trim() }));
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [searchTerm]);

  // A busca por tecido ou cor é feita pela API; espera o usuário parar de digitar.
  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
  }, [carregar]);

  const total = estoqueData.length;
  // Só visual: a barrinha de cada linha é proporcional ao maior saldo da lista.
  const maiorSaldo = Math.max(0, ...estoqueData.map((item) => Number(item.metragem)));

  return (
    <div style={styles.container}>
      {/* Cabeçalho */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Estoque</h1>
          <p style={styles.subtitle}>{total} {total === 1 ? 'linha de estoque' : 'linhas de estoque'}</p>
        </div>
        <button onClick={() => { setAviso(''); setIsModalOpen(true); }} className="btn-principal-pagina" style={styles.btnPrimary}>
          <Plus size={18} />
          Registrar entrada
        </button>
      </div>

      {/* Barra de Pesquisa */}
      <div style={styles.toolbar}>
        <div className="filtro-busca" style={styles.searchBox}>
          <Search size={18} color="var(--texto-fraco)" style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Buscar por nome do tecido, cor ou código..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
        </div>
      </div>

      {aviso && <div role="status" style={styles.alertOk}>{aviso}</div>}
      {erro && <div role="alert" style={styles.alertError}>{erro}</div>}

      {/* Tabela de Estoque */}
      <div className="cartoes-moldura" style={styles.tableContainer}>
        <div style={styles.tableScroll}>
          <table className="tabela-cartoes tabela-estoque" style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Tecido</th>
                <th style={styles.th}>Código</th>
                <th style={styles.th}>Cor</th>
                <th style={{ ...styles.th, textAlign: 'right' }}>Metragem disponível</th>
              </tr>
            </thead>
            <tbody>
              {estoqueData.map((item) => (
                // Estoque baixo (< 20 m) vem calculado pela API (regra 6.6): número e barra em vinho, com o selo "baixo".
                <tr key={item.id} style={styles.tr}>
                  <td data-label="Tecido" style={styles.td}>{item.tecido}</td>
                  <td data-label="Código" style={styles.td}>{item.codigo || '—'}</td>
                  <td data-label="Cor" style={styles.td}>{item.cor}</td>
                  <td data-label="Metragem disponível" style={{ ...styles.td, ...styles.tdMetragem }}>
                    <div style={styles.metragemLinha}>
                      {item.estoqueBaixo && <span style={styles.badgeBaixo}>baixo</span>}
                      <span className="numero estoque-metragem" style={{ ...styles.metragem, color: item.estoqueBaixo ? 'var(--vinho)' : 'var(--texto)' }}>
                        {formatarMetragem(item.metragem)}
                      </span>
                    </div>
                    <span style={styles.barraTrilho} aria-hidden="true">
                      <span
                        style={{
                          ...styles.barra,
                          width: `${maiorSaldo > 0 ? (Number(item.metragem) / maiorSaldo) * 100 : 0}%`,
                          backgroundColor: item.estoqueBaixo ? 'var(--vinho)' : 'var(--indigo-3)',
                        }}
                      />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {carregando && <p style={styles.emptyState}>Carregando estoque...</p>}
        {!carregando && !erro && total === 0 && (
          <p style={styles.emptyState}>Nenhum item encontrado.</p>
        )}
      </div>

      {/* Modal de Nova Entrada */}
      {isModalOpen && (
        <ModalNovaEntrada
          onClose={() => setIsModalOpen(false)}
          onSaved={(entrada) => {
            setIsModalOpen(false);
            setAviso(`Entrada registrada: ${formatarMetragem(entrada.metragem)} de ${entrada.tecido} (${entrada.descricaoCor}). Saldo atual: ${formatarMetragem(entrada.saldoAtual)}.`);
            carregar();
          }}
        />
      )}
    </div>
  );
}

// Data de hoje (AAAA-MM-DD) no fuso local; toISOString() usaria UTC e viraria o dia após as 21h no Brasil
function hojeLocal() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

// Componente do Modal. Erros de validação aparecem abaixo do campo.
function ModalNovaEntrada({ onClose, onSaved }) {
  // O modal pede tecido, cor (obrigatória), código (opcional), metragem e data de entrada
  const [tecidos, setTecidos] = useState([]);
  // Linhas de estoque que a API já devolve (idTecido, cor, codigo): servem para sugerir as cores do tecido
  // e para avisar quando a cor digitada ainda não existe. Se não carregarem, o modal funciona sem sugestão nem aviso.
  const [linhas, setLinhas] = useState([]);
  const [linhasCarregadas, setLinhasCarregadas] = useState(false);
  const [codigoAuto, setCodigoAuto] = useState(''); // código que o sistema preencheu ao escolher uma cor existente
  const { confirmar, dialogo } = useConfirmacao();
  const [idTecido, setIdTecido] = useState('');
  const [cor, setCor] = useState('');
  const [codigo, setCodigo] = useState('');
  const [metragem, setMetragem] = useState('');
  const [dataEntrada, setDataEntrada] = useState(hojeLocal);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    listarTecidosAtivos()
      .then(setTecidos)
      .catch((e) => setErroGeral(e.message));
    listarEstoque()
      .then((lista) => { setLinhas(lista); setLinhasCarregadas(true); })
      .catch(() => { /* sem as linhas, só não há sugestão de cor nem aviso de cor nova */ });
  }, []);

  const limparErro = (campo) => setErros((atual) => ({ ...atual, [campo]: undefined }));

  // A cor é comparada sem diferenciar maiúsculas, como a API faz.
  const mesmaCor = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const linhaDaCor = (idDoTecido, nomeCor) => (
    nomeCor.trim() ? linhas.find((l) => String(l.idTecido) === String(idDoTecido) && mesmaCor(l.cor, nomeCor)) : undefined
  );
  const coresDoTecido = linhas.filter((l) => String(l.idTecido) === String(idTecido));

  // Ao escolher uma cor que já existe para o tecido, o código dela é preenchido. Se a cor deixa de existir e o código
  // ainda é o que o sistema tinha preenchido, ele é limpo. Se a pessoa mudar o código, a API recusa e a mensagem dela aparece.
  const sincronizarCodigo = (idDoTecido, nomeCor) => {
    const existente = linhaDaCor(idDoTecido, nomeCor);
    if (existente) {
      const codigoExistente = existente.codigo ?? '';
      setCodigo(codigoExistente);
      setCodigoAuto(codigoExistente);
      limparErro('codigo');
    } else if (codigoAuto && codigo === codigoAuto) {
      setCodigo('');
      setCodigoAuto('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroGeral('');

    const novosErros = {};
    if (!idTecido) novosErros.idTecido = 'O tecido é obrigatório';
    if (!cor.trim()) novosErros.cor = 'A cor é obrigatória';
    else if (cor.trim().length > 50) novosErros.cor = 'A cor pode ter no máximo 50 caracteres';
    if (codigo.trim().length > 20) novosErros.codigo = 'O código pode ter no máximo 20 caracteres';
    if (metragem === '' || Number(metragem) <= 0) novosErros.metragem = 'A metragem deve ser maior que zero';
    if (!dataEntrada) novosErros.dataEntrada = 'A data de entrada é obrigatória';
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    // Cor que ainda não existe para o tecido: pede confirmação antes de criar a linha. Cancelar não envia nada.
    if (linhasCarregadas && !linhaDaCor(idTecido, cor)) {
      const nomeDoTecido = tecidos.find((tec) => String(tec.id) === String(idTecido))?.nome ?? 'selecionado';
      const criar = await confirmar({
        titulo: 'Criar cor nova?',
        mensagem: `A cor '${cor.trim()}' ainda não existe para o tecido ${nomeDoTecido}. Criar como cor nova?`,
        rotuloConfirmar: 'Criar cor nova',
      });
      if (!criar) return;
    }

    setSalvando(true);
    try {
      const entrada = await registrarEntrada({
        idTecido: Number(idTecido),
        cor: cor.trim(),
        codigo: codigo.trim(),
        metragem: Number(metragem),
        dataEntrada,
      });
      onSaved(entrada);
    } catch (err) {
      // "campos" da API: cada erro de validação vai abaixo do campo correspondente.
      const campos = err.detalhes?.campos ?? [];
      if (campos.length > 0) {
        setErros(Object.fromEntries(campos.map((c) => [c.campo, c.mensagem])));
      } else {
        setErroGeral(err.message);
      }
    } finally {
      setSalvando(false);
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

  return (
    <div className="modal-fundo" style={styles.modalOverlay}>
      <div className="modal-folha" style={styles.modalCard}>
        {dialogo}
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>Registrar entrada de estoque</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" style={styles.closeBtn}><X size={20} color="var(--texto-suave)" /></button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('idTecido')} style={styles.label}>Tecido</label>
            <select
              {...ligacao('idTecido')}
              value={idTecido}
              onChange={(e) => { setIdTecido(e.target.value); limparErro('idTecido'); sincronizarCodigo(e.target.value, cor); }}
              style={styles.input}
            >
              <option value="">Selecione o tecido</option>
              {tecidos.map((t) => (
                <option key={t.id} value={t.id}>{t.nome}</option>
              ))}
            </select>
            {campoErro('idTecido')}
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.inputGroup, flex: 2 }}>
              <label htmlFor={idCampo('cor')} style={styles.label}>Cor *</label>
              <input
                {...ligacao('cor')}
                type="text"
                list={idCampo('cores')}
                placeholder="Ex: Marinho"
                maxLength={50}
                value={cor}
                onChange={(e) => { setCor(e.target.value); limparErro('cor'); sincronizarCodigo(idTecido, e.target.value); }}
                style={styles.input}
              />
              {/* Cores que já existem para o tecido escolhido (autocompletar) */}
              <datalist id={idCampo('cores')}>
                {coresDoTecido.map((l) => (
                  <option key={l.id} value={l.cor} label={l.codigo ? `código ${l.codigo}` : undefined} />
                ))}
              </datalist>
              {campoErro('cor')}
            </div>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('codigo')} style={styles.label}>Código</label>
              <input
                {...ligacao('codigo')}
                type="text"
                placeholder="Ex: 05"
                maxLength={20}
                value={codigo}
                onChange={(e) => { setCodigo(e.target.value); limparErro('codigo'); }}
                style={styles.input}
              />
              {campoErro('codigo')}
            </div>
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('metragem')} style={styles.label}>Metragem (m)</label>
              <input
                {...ligacao('metragem')}
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder="0,00"
                value={metragem}
                onChange={(e) => { setMetragem(e.target.value); limparErro('metragem'); }}
                style={styles.input}
              />
              {campoErro('metragem')}
            </div>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('dataEntrada')} style={styles.label}>Data de entrada</label>
              <input
                {...ligacao('dataEntrada')}
                type="date"
                value={dataEntrada}
                onChange={(e) => { setDataEntrada(e.target.value); limparErro('dataEntrada'); }}
                style={styles.input}
              />
              {campoErro('dataEntrada')}
            </div>
          </div>

          {erroGeral && <p role="alert" style={styles.fieldError}>{erroGeral}</p>}

          <div className="modal-rodape" style={styles.modalFooter}>
            <button type="button" onClick={onClose} style={styles.btnCancel}>Cancelar</button>
            <button type="submit" disabled={salvando} style={styles.btnSubmit}>{salvando ? 'Registrando...' : 'Registrar'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Estilos In-line (cores só por tokens do index.css)
const styles = {
  container: {},
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: 'clamp(30px, 3vw, 38px)', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.1 },
  subtitle: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },
  btnPrimary: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '42px', backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: 'none', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  searchBox: { position: 'relative', flex: '1 1 250px', maxWidth: '400px', minWidth: 0 },
  searchIcon: { position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' },
  searchInput: { width: '100%', minHeight: '42px', padding: '0.5rem 1rem 0.5rem 2.5rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', backgroundColor: 'var(--campo)', color: 'var(--texto)', fontSize: '1rem', boxSizing: 'border-box' },
  emptyState: { textAlign: 'center', padding: '2rem', color: 'var(--texto-suave)', fontSize: '0.9375rem', margin: 0 },
  alertError: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },
  alertOk: { backgroundColor: 'var(--musgo-fundo)', borderLeft: '3px solid var(--musgo)', color: 'var(--musgo)', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },
  fieldError: { color: 'var(--vinho)', fontSize: '0.8125rem', margin: 0 },
  toolbar: { marginBottom: '1.25rem' },
  tableContainer: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)' },
  tableScroll: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  th: { padding: '0.75rem 1rem', borderBottom: '1px solid var(--borda)', fontSize: '0.8125rem', fontWeight: '600', color: 'var(--texto-suave)', whiteSpace: 'nowrap' },
  tr: {},
  td: { padding: '0.75rem 1rem', fontSize: '0.9375rem', color: 'var(--texto)', borderBottom: '1px solid #ece4d6', verticalAlign: 'middle' },
  tdMetragem: { textAlign: 'right', minWidth: '150px' },
  metragemLinha: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' },
  metragem: { fontWeight: '600' },
  badgeBaixo: { border: '1px solid var(--vinho)', color: 'var(--vinho)', padding: '0 0.375rem', borderRadius: '2px', fontSize: '0.75rem', fontWeight: '600' },
  barraTrilho: { display: 'block', height: '5px', marginTop: '0.375rem', backgroundColor: 'var(--linho)', borderRadius: '2px', overflow: 'hidden' },
  barra: { display: 'block', height: '100%', borderRadius: '2px' },

  // Modal (DESIGN 5)
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(31, 47, 88, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' },
  modalCard: { backgroundColor: 'var(--papel)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-modal)', width: '100%', maxWidth: '500px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' },
  modalTitle: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: 0 },
  closeBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 },
  form: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  row: { display: 'flex', gap: '1rem', flexWrap: 'wrap' },
  label: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto)' },
  input: { minHeight: '42px', padding: '0.55rem 0.75rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', backgroundColor: 'var(--campo)', color: 'var(--texto)', fontSize: '1rem', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' },
  modalFooter: { display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' },
  btnCancel: { minHeight: '42px', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', color: 'var(--texto)', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
  btnSubmit: { minHeight: '42px', backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: 'none', padding: '0 1.5rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
};
