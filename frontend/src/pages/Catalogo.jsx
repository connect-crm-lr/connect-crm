import { useCallback, useEffect, useId, useState } from 'react';
import { Search, Plus, X } from 'lucide-react';
import {
  listarTecidos,
  criarTecido,
  atualizarTecido,
  desativarTecido,
  reativarTecido,
} from '../services/tecidos';
import { useConfirmacao } from '../components/useConfirmacao';

const formatarPreco = (valor) =>
  Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const formatarLargura = (valor) =>
  Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Cores de fundo da amostra de trama; alternam pela posição do card (só visual, DESIGN 7.6).
const FUNDOS_TRAMA = ['var(--indigo-3)', 'var(--vinho)', 'var(--musgo)', '#b9ab92'];

// Foto por URL; sem foto (ou com URL que não carrega) mostra a amostra de trama em CSS.
function FotoTecido({ url, nome, indice }) {
  const [falhou, setFalhou] = useState(false);
  if (!url || falhou) {
    return (
      <div style={{ ...styles.noImage, backgroundColor: FUNDOS_TRAMA[indice % FUNDOS_TRAMA.length] }} role="img" aria-label={`${nome}: sem foto`}>
        <span style={styles.etiquetaSemFoto}>sem foto</span>
      </div>
    );
  }
  return <img src={url} alt={nome} style={styles.image} onError={() => setFalhou(true)} />;
}

export default function Catalogo() {
  const [searchTerm, setSearchTerm] = useState('');
  const [mostrarInativos, setMostrarInativos] = useState(false);
  const [catalogoData, setCatalogoData] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modal, setModal] = useState(null); // null = fechado; {} = novo; tecido = edição
  const { confirmar, dialogo } = useConfirmacao();

  const carregar = useCallback(async () => {
    setErro('');
    try {
      setCatalogoData(await listarTecidos({ busca: searchTerm.trim(), incluirInativos: mostrarInativos }));
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [searchTerm, mostrarInativos]);

  // A busca por nome ou composição (RF08) é feita pela API; espera o usuário parar de digitar.
  useEffect(() => {
    const espera = setTimeout(carregar, 300);
    return () => clearTimeout(espera);
  }, [carregar]);

  const alterarSituacao = async (item) => {
    if (item.ativo && !(await confirmar({
      titulo: 'Desativar tecido',
      mensagem: `Desativar o tecido "${item.nome}"? Ele deixa de aparecer no catálogo e no estoque.`,
      destrutivo: true,
    }))) {
      return;
    }
    try {
      await (item.ativo ? desativarTecido(item.id) : reativarTecido(item.id));
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  };

  const total = catalogoData.length;

  return (
    <div style={styles.container}>
      {dialogo}
      {/* Cabeçalho */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Catálogo de Tecidos</h1>
          <p style={styles.subtitle}>{total} {total === 1 ? 'tecido cadastrado' : 'tecidos cadastrados'}</p>
        </div>
        <button onClick={() => setModal({})} className="btn-principal-pagina" style={styles.btnPrimary}>
          <Plus size={18} />
          Novo Tecido
        </button>
      </div>

      {/* Barra de Pesquisa */}
      <div style={styles.toolbar}>
        <div className="filtro-busca" style={styles.searchBox}>
          <Search size={18} color="var(--texto-fraco)" style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Buscar por nome ou composição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={styles.searchInput}
          />
        </div>
        <label style={styles.toggle}>
          <input type="checkbox" checked={mostrarInativos} onChange={(e) => setMostrarInativos(e.target.checked)} />
          Mostrar inativos
        </label>
      </div>

      {erro && <div role="alert" style={styles.alertError}>{erro}</div>}

      {/* Grade de Produtos */}
      <div className="catalogo-grade" style={styles.grid}>
        {catalogoData.map((item, indice) => (
          <div key={item.id} style={{ ...styles.card, opacity: item.ativo ? 1 : 0.7 }}>
            <div className="catalogo-foto" style={styles.imageContainer}>
              <FotoTecido key={item.fotoUrl} url={item.fotoUrl} nome={item.nome} indice={indice} />
            </div>

            <div style={styles.cardContent}>
              <h2 style={styles.productName}>{item.nome}</h2>
              {item.composicao && <p style={styles.productSpecs}>{item.composicao}</p>}
              {(item.gramatura || item.largura) && (
                <p style={styles.productSpecs}>
                  {[item.gramatura && `${item.gramatura} g/m²`, item.largura && `${formatarLargura(item.largura)} m`]
                    .filter(Boolean).join(' · ')}
                </p>
              )}
              <p style={styles.productPrice}>{formatarPreco(item.precoMetro)}<span style={styles.priceUnit}>/m</span></p>
              {!item.ativo && <span style={styles.inativoBadge}>Inativo</span>}
            </div>

            <div style={styles.cardFooter}>
              <button style={styles.btnEditar} onClick={() => setModal(item)}>Editar</button>
              {item.ativo ? (
                <button style={styles.btnDesativar} onClick={() => alterarSituacao(item)}>Desativar</button>
              ) : (
                <button style={styles.btnReativar} onClick={() => alterarSituacao(item)}>Reativar</button>
              )}
            </div>
          </div>
        ))}
      </div>
      {carregando && <p style={styles.emptyState}>Carregando catálogo...</p>}
      {!carregando && !erro && total === 0 && (
        <p style={styles.emptyState}>Nenhum tecido encontrado.</p>
      )}

      {/* Modal de Novo Tecido / Editar Tecido */}
      {modal && (
        <ModalTecido
          tecido={modal.id ? modal : null}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            carregar();
          }}
        />
      )}
    </div>
  );
}

// Só nome e preço por metro são obrigatórios (AGENTS 7.3). Erros aparecem abaixo do campo.
function ModalTecido({ tecido, onClose, onSaved }) {
  const [formData, setFormData] = useState({
    fotoUrl: tecido?.fotoUrl ?? '',
    nome: tecido?.nome ?? '',
    composicao: tecido?.composicao ?? '',
    gramatura: tecido?.gramatura ?? '',
    largura: tecido?.largura ?? '',
    precoMetro: tecido?.precoMetro ?? '',
  });
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErros({ ...erros, [e.target.name]: undefined });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroGeral('');

    const novosErros = {};
    if (!String(formData.nome).trim()) novosErros.nome = 'O nome do tecido é obrigatório';
    if (formData.precoMetro === '' || Number(formData.precoMetro) <= 0) {
      novosErros.precoMetro = 'O preço por metro é obrigatório e deve ser maior que zero';
    }
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    // Campos opcionais vazios vão como null.
    const dados = {
      nome: formData.nome.trim(),
      composicao: String(formData.composicao).trim() || null,
      gramatura: formData.gramatura === '' ? null : Number(formData.gramatura),
      largura: formData.largura === '' ? null : Number(formData.largura),
      precoMetro: Number(formData.precoMetro),
      fotoUrl: String(formData.fotoUrl).trim() || null,
    };

    setSalvando(true);
    try {
      await (tecido ? atualizarTecido(tecido.id, dados) : criarTecido(dados));
      onSaved();
    } catch (err) {
      // "campos" da API: cada erro de validação vai abaixo do campo correspondente.
      const campos = err.detalhes?.campos ?? [];
      if (campos.length > 0) {
        setErros(Object.fromEntries(campos.map((c) => [c.campo, c.mensagem])));
      } else if (err.message?.startsWith('A URL da foto')) {
        // Validação da URL da foto (422, sem "campos"): mostra abaixo do campo da foto.
        setErros({ fotoUrl: err.message });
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
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>{tecido ? 'Editar Tecido' : 'Novo Tecido'}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" style={styles.closeBtn}><X size={20} color="var(--texto-suave)" /></button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('fotoUrl')} style={styles.label}>URL da foto (opcional)</label>
            <input
              {...ligacao('fotoUrl')} name="fotoUrl" type="url" placeholder="https://..."
              value={formData.fotoUrl} onChange={handleChange} style={styles.input}
            />
            {campoErro('fotoUrl')}
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('nome')} style={styles.label}>Nome *</label>
            <input {...ligacao('nome')} name="nome" type="text" value={formData.nome} onChange={handleChange} style={styles.input} />
            {campoErro('nome')}
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('composicao')} style={styles.label}>Composição</label>
            <input
              {...ligacao('composicao')} name="composicao" type="text" placeholder="Ex: 100% Algodão"
              value={formData.composicao} onChange={handleChange} style={styles.input}
            />
            {campoErro('composicao')}
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('gramatura')} style={styles.label}>Gramatura (g/m²)</label>
              <input {...ligacao('gramatura')} name="gramatura" type="number" inputMode="numeric" value={formData.gramatura} onChange={handleChange} style={styles.input} />
              {campoErro('gramatura')}
            </div>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('largura')} style={styles.label}>Largura (m)</label>
              <input {...ligacao('largura')} name="largura" type="number" inputMode="decimal" step="0.01" value={formData.largura} onChange={handleChange} style={styles.input} />
              {campoErro('largura')}
            </div>
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('precoMetro')} style={styles.label}>Preço por metro (R$) *</label>
            <input {...ligacao('precoMetro')} name="precoMetro" type="number" inputMode="decimal" step="0.01" value={formData.precoMetro} onChange={handleChange} style={styles.input} />
            {campoErro('precoMetro')}
          </div>

          {erroGeral && <p role="alert" style={styles.fieldError}>{erroGeral}</p>}

          <div className="modal-rodape" style={styles.modalFooter}>
            <button type="button" onClick={onClose} style={styles.btnCancel}>Cancelar</button>
            <button type="submit" disabled={salvando} style={styles.btnSubmit}>{salvando ? 'Salvando...' : 'Salvar'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Estilos in-line (cores só por tokens do index.css)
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
  toolbar: { marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' },
  toggle: { display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9375rem', color: 'var(--texto)', minHeight: '40px' },

  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '1.25rem' },
  card: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)', overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  imageContainer: { width: '100%', height: '150px', backgroundColor: 'var(--linho)' },
  image: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  // Amostra de trama (xadrez em CSS) no lugar da foto
  noImage: { width: '100%', height: '100%', display: 'flex', alignItems: 'flex-end', backgroundImage: 'linear-gradient(90deg, rgba(239, 233, 223, 0.3) 50%, transparent 0), linear-gradient(rgba(239, 233, 223, 0.3) 50%, transparent 0)', backgroundSize: '18px 18px' },
  etiquetaSemFoto: { margin: '0 0 10px 10px', padding: '0.125rem 0.5rem', backgroundColor: 'var(--papel)', color: 'var(--texto-suave)', borderRadius: '2px', fontSize: '0.75rem', fontWeight: '600' },
  cardContent: { padding: '1.125rem 1.25rem', flex: 1 },
  productName: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.375rem', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.2 },
  productSpecs: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: '0 0 0.25rem 0' },
  productPrice: { fontSize: '1.3125rem', fontWeight: '600', color: 'var(--indigo)', margin: '0.75rem 0 0 0' },
  priceUnit: { fontSize: '0.875rem', color: 'var(--texto-suave)', fontWeight: '400' },
  inativoBadge: { display: 'inline-block', marginTop: '0.5rem', padding: '0.125rem 0.5rem', borderRadius: '2px', backgroundColor: 'var(--linho)', color: 'var(--texto-suave)', fontSize: '0.8125rem', fontWeight: '600' },
  cardFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.25rem 0.75rem', borderTop: '1px dashed var(--fio)' },
  btnEditar: { minHeight: '40px', background: 'none', border: 'none', padding: '0 0.5rem', color: 'var(--indigo-2)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  btnDesativar: { minHeight: '40px', background: 'none', border: 'none', padding: '0 0.5rem', color: 'var(--vinho)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  btnReativar: { minHeight: '40px', backgroundColor: 'var(--musgo)', border: 'none', padding: '0 0.875rem', borderRadius: 'var(--raio-botao)', color: 'white', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },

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
