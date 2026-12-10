import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Search, Plus, MessageSquare, X } from 'lucide-react';
import FichaCliente from '../components/FichaCliente';
import Paginacao from '../components/Paginacao';
import { useConfirmacao } from '../components/useConfirmacao';
import './Clientes.css';
import { listarClientesPagina, criarCliente, atualizarCliente, reativarCliente } from '../services/clientes';
import { listarPedidos } from '../services/pedidos';
import { listarTags, consultarUsoTag, excluirTag } from '../services/tags';
import {
  formatarTelefone,
  mascararTelefone,
  soDigitos,
  telefoneParaApi,
  telefoneParaCampo,
} from '../utils/formatadores';

// As 27 UFs, em ordem alfabética; GO é o padrão do cadastro (cliente novo).
const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const UF_PADRAO = 'GO';

const pluralClientes = (n) => `${n} ${n === 1 ? 'cliente' : 'clientes'}`;

export default function Clientes() {
  const [searchTerm, setSearchTerm] = useState('');
  const [idTagSelecionada, setIdTagSelecionada] = useState(null); // null = "Todos"
  const [mostrarInativos, setMostrarInativos] = useState(false);
  const [pagina, setPagina] = useState(0); // começa em 0, como na API; mudar busca, tag ou inativos volta para 0
  const [dados, setDados] = useState({ itens: [], totalItens: 0, totalPaginas: 0 });
  const ultimaConsulta = useRef(0); // só a resposta da consulta mais nova vale
  const clientes = dados.itens;
  const [comPedidoEmAberto, setComPedidoEmAberto] = useState(new Set()); // ids dos clientes com pedido EM_ABERTO
  const [tags, setTags] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [idFicha, setIdFicha] = useState(null);
  const [versaoFicha, setVersaoFicha] = useState(0); // muda a cada cliente salvo, para a ficha buscar os dados de novo
  const [modal, setModal] = useState(null); // null = fechado; {} = novo; cliente = edição
  const { confirmar, dialogo } = useConfirmacao();

  const carregarTags = useCallback(async () => {
    try {
      setTags(await listarTags());
    } catch (e) {
      setErro(e.message);
    }
  }, []);

  const carregarClientes = useCallback(async () => {
    setErro('');
    const consulta = ++ultimaConsulta.current;
    try {
      // A tarja "Pedido em aberto" é calculada por consulta (regra 6.2): pedidos EM_ABERTO de todos os clientes.
      const [resposta, emAberto] = await Promise.all([
        listarClientesPagina({
          busca: searchTerm.trim(),
          idTag: idTagSelecionada,
          incluirInativos: mostrarInativos,
          pagina,
        }),
        listarPedidos({ status: 'EM_ABERTO' }),
      ]);
      if (consulta !== ultimaConsulta.current) return;
      // A página pedida deixou de existir (a lista encolheu): vai para a última.
      if (pagina > 0 && pagina >= resposta.totalPaginas) {
        setPagina(Math.max(0, resposta.totalPaginas - 1));
        return;
      }
      setDados(resposta);
      setComPedidoEmAberto(new Set(emAberto.map((p) => p.idCliente)));
    } catch (e) {
      if (consulta === ultimaConsulta.current) setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [searchTerm, idTagSelecionada, mostrarInativos, pagina]);

  // Tags para o filtro e para as sugestões do modal; recarregadas depois de salvar ou excluir.
  useEffect(() => {
    let cancelado = false;
    listarTags()
      .then((dados) => { if (!cancelado) setTags(dados); })
      .catch((e) => { if (!cancelado) setErro(e.message); });
    return () => { cancelado = true; };
  }, []);

  // A busca é feita pela API; espera o usuário parar de digitar.
  useEffect(() => {
    const espera = setTimeout(carregarClientes, 300);
    return () => clearTimeout(espera);
  }, [carregarClientes]);

  // A mensagem de sucesso some sozinha depois de alguns segundos.
  useEffect(() => {
    if (!sucesso) return undefined;
    const timer = setTimeout(() => setSucesso(''), 4000);
    return () => clearTimeout(timer);
  }, [sucesso]);

  const tagSelecionada = tags.find((t) => t.id === idTagSelecionada);

  const handleWhatsAppList = (e, cliente) => {
    e.stopPropagation(); // Evita que o clique no botão abra a ficha
    let mensagem = `Olá ${cliente.nome}, como podemos ajudar hoje?`;
    if (tagSelecionada) {
      mensagem = `Olá ${cliente.nome}, acabou de chegar um novo mostruário de ${tagSelecionada.nome}, posso agendar uma visita?`;
    }
    // wa.me/<telefone> exatamente como gravado (já tem o DDI 55), sem acrescentar nada.
    const url = `https://wa.me/${cliente.telefone}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleReativar = async (e, cliente) => {
    e.stopPropagation();
    try {
      await reativarCliente(cliente.id);
      await carregarClientes();
    } catch (err) {
      setErro(err.message);
    }
  };

  // Excluir a tag remove os vínculos com os clientes; confirma informando em quantos clientes ela está.
  const handleExcluirTag = async (tag) => {
    try {
      const uso = await consultarUsoTag(tag.id);
      const quantos = pluralClientes(uso.quantidadeClientes);
      const confirmado = await confirmar({
        titulo: 'Excluir tag',
        mensagem: `A tag "${tag.nome}" está em ${quantos}. Excluir remove a tag desses clientes. Deseja excluir?`,
        destrutivo: true,
      });
      if (!confirmado) return;
      await excluirTag(tag.id);
      if (idTagSelecionada === tag.id) {
        setIdTagSelecionada(null);
        setPagina(0);
      }
      await Promise.all([carregarTags(), carregarClientes()]);
      if (idFicha) setIdFicha(null);
    } catch (e) {
      setErro(e.message);
    }
  };

  return (
    <div className="clientes-pagina" style={styles.layoutWrapper}>
      {dialogo}

      <div style={styles.mainContainer}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Clientes</h1>
            <p style={styles.subtitle}>{pluralClientes(dados.totalItens)}</p>
          </div>
          <button className="btn-principal-pagina" style={styles.btnPrimary} onClick={() => setModal({})}>
            <Plus size={18} />
            Novo Cliente
          </button>
        </div>

        <div style={styles.toolbar}>
          <div className="filtro-busca" style={styles.searchBox}>
            <Search size={18} color="var(--texto-fraco)" style={styles.searchIcon} />
            <input
              type="text"
              placeholder="Buscar por nome..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPagina(0); }}
              style={styles.searchInput}
            />
          </div>
          <label style={styles.toggle}>
            <input type="checkbox" checked={mostrarInativos} onChange={(e) => { setMostrarInativos(e.target.checked); setPagina(0); }} />
            Mostrar inativos
          </label>
        </div>

        {/* Filtro por tag: "Todos" + uma etiqueta por tag, cada uma com "x" para excluí-la */}
        <div className="filtro-tags" style={styles.tagFilter}>
          <button
            onClick={() => { setIdTagSelecionada(null); setPagina(0); }}
            style={{ ...styles.chip, padding: '0.5rem 0.875rem', ...(idTagSelecionada === null ? styles.chipAtivo : {}) }}
          >
            Todos
          </button>
          {tags.map((tag) => (
            <span key={tag.id} style={{ ...styles.chip, ...(idTagSelecionada === tag.id ? styles.chipAtivo : {}) }}>
              <button onClick={() => { setIdTagSelecionada(tag.id); setPagina(0); }} style={styles.chipNome}>{tag.nome}</button>
              <button
                className="chip-x"
                onClick={() => handleExcluirTag(tag)}
                style={{ ...styles.chipX, ...(idTagSelecionada === tag.id ? styles.chipXAtivo : {}) }}
                aria-label={`Excluir a tag ${tag.nome}`}
                title="Excluir tag"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>

        {erro && <div role="alert" style={styles.alertError}>{erro}</div>}
        {sucesso && <div role="status" style={styles.alertOk}>{sucesso}</div>}

        {/* Lista em tabela: a linha inteira abre a ficha */}
        <div className="cartoes-moldura" style={styles.tabelaCard}>
          <div style={styles.tabelaScroll}>
            <table className="tabela-cartoes tabela-clientes" style={styles.tabela}>
              <thead>
                <tr>
                  <th style={styles.th}>Cliente</th>
                  <th className="col-cidade" style={styles.th}>Cidade/UF</th>
                  <th style={styles.th}>Tags</th>
                  <th style={styles.th}>Situação</th>
                  <th style={{ ...styles.th, textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => {
                  const isSelected = idFicha === cliente.id;

                  return (
                    <tr
                      key={cliente.id}
                      className="cliente-linha"
                      style={{
                        ...styles.tr,
                        ...(isSelected ? styles.trSelecionada : {}),
                        opacity: cliente.ativo ? 1 : 0.75,
                      }}
                      onClick={() => setIdFicha(cliente.id)}
                    >
                      <td data-label="Cliente" className="cel-nome" style={styles.td}>
                        <strong style={styles.clientName}>{cliente.nome}</strong>
                        <span style={styles.clientPhone}>{formatarTelefone(cliente.telefone)}</span>
                      </td>
                      <td data-label="Cidade/UF" className="col-cidade cel-cidade" style={styles.td}>{[cliente.cidade, cliente.uf].filter(Boolean).join(' / ') || '—'}</td>
                      <td data-label="Tags" className="cel-tags" style={styles.td}>
                        <div style={styles.tagsContainer}>
                          {cliente.tags.map((tag) => (
                            <span key={tag.id} style={styles.tagBadge}>{tag.nome}</span>
                          ))}
                        </div>
                      </td>
                      <td data-label="Situação" className="cel-situacao" style={styles.td}>
                        {comPedidoEmAberto.has(cliente.id) && (
                          <span style={styles.seloAberto}>
                            <span aria-hidden="true" style={styles.bolinhaAberto} />
                            Pedido em aberto
                          </span>
                        )}
                        {!cliente.ativo && <span style={styles.badgeInativo}>Inativo</span>}
                      </td>
                      <td data-label="Ações" className="cel-acoes" style={{ ...styles.td, textAlign: 'right' }}>
                        <div style={styles.acoesLinha}>
                          {cliente.ativo ? (
                            <button onClick={(e) => handleWhatsAppList(e, cliente)} style={styles.btnWhatsApp}>
                              <MessageSquare size={16} style={{ color: 'var(--zap)' }} />
                              WhatsApp
                            </button>
                          ) : (
                            <button onClick={(e) => handleReativar(e, cliente)} style={styles.btnReativar}>
                              Reativar
                            </button>
                          )}
                          {/* Com a ficha aberta a tabela fica estreita: a linha inteira já abre a ficha. */}
                          {!idFicha && <button onClick={() => setIdFicha(cliente.id)} style={styles.btnVerFicha}>Ver ficha</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {carregando && <p style={styles.emptyState}>Carregando clientes...</p>}
          {!carregando && !erro && clientes.length === 0 && (
            <p style={styles.emptyState}>Nenhum cliente encontrado.</p>
          )}
        </div>

        <Paginacao
          pagina={pagina}
          totalPaginas={dados.totalPaginas}
          totalItens={dados.totalItens}
          singular="cliente"
          plural="clientes"
          aoMudar={setPagina}
        />
      </div>

      {idFicha && (
        <FichaCliente
          key={`${idFicha}-${versaoFicha}`}
          idCliente={idFicha}
          onClose={() => setIdFicha(null)}
          onEditar={(cliente) => setModal(cliente)}
          onAlterado={carregarClientes}
        />
      )}

      {modal && (
        <ModalCliente
          cliente={modal.id ? modal : null}
          tagsExistentes={tags}
          onClose={() => setModal(null)}
          onSaved={(salvo) => {
            // Só o cadastro mostra a mensagem; a edição já reabre a ficha com os dados novos.
            if (!modal.id) setSucesso('Cliente cadastrado com sucesso');
            setModal(null);
            carregarTags();
            carregarClientes();
            // Reabre a ficha para refletir os dados salvos: a versão nova no key faz a ficha remontar e buscar o cliente de novo.
            setVersaoFicha((v) => v + 1);
            setIdFicha(salvo.id);
          }}
        />
      )}
    </div>
  );
}

// Cadastro e edição. Telefone digitado com máscara e enviado só com dígitos e DDI 55 (regra 6.4).
// As tags são enviadas pelo nome; o back cria na hora as que ainda não existem.
function ModalCliente({ cliente, tagsExistentes, onClose, onSaved }) {
  const [form, setForm] = useState({
    nome: cliente?.nome ?? '',
    telefone: cliente ? telefoneParaCampo(cliente.telefone) : '',
    email: cliente?.email ?? '',
    cpfCnpj: cliente?.cpfCnpj ?? '',
    cidade: cliente?.cidade ?? '',
    uf: cliente ? (cliente.uf ?? '') : UF_PADRAO,
  });
  const [tags, setTags] = useState(cliente ? cliente.tags.map((t) => t.nome) : []);
  const [novaTag, setNovaTag] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [salvando, setSalvando] = useState(false);

  const limparErro = (campo) => setErros((atual) => ({ ...atual, [campo]: undefined }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    const novo = name === 'telefone' ? mascararTelefone(value) : name === 'uf' ? value.toUpperCase().slice(0, 2) : value;
    setForm({ ...form, [name]: novo });
    limparErro(name);
  };

  // Reaproveita a tag existente sem diferenciar maiúsculas (regra 6.4) e evita repetir na lista.
  const adicionarTag = () => {
    const nome = novaTag.trim();
    if (!nome) return;
    const existente = tagsExistentes.find((t) => t.nome.toLowerCase() === nome.toLowerCase());
    const final = existente ? existente.nome : nome;
    if (!tags.some((t) => t.toLowerCase() === final.toLowerCase())) setTags([...tags, final]);
    setNovaTag('');
    limparErro('tags');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroGeral('');

    const novosErros = {};
    if (!form.nome.trim()) novosErros.nome = 'O nome é obrigatório';
    const digitosTel = soDigitos(form.telefone);
    if (digitosTel.length < 10 || digitosTel.length > 11) {
      novosErros.telefone = 'Informe o DDD e o número (ex.: (62) 99999-8888)';
    }
    const digitosDoc = soDigitos(form.cpfCnpj);
    if (digitosDoc && digitosDoc.length !== 11 && digitosDoc.length !== 14) {
      novosErros.cpfCnpj = 'O CPF deve ter 11 dígitos e o CNPJ, 14';
    }
    if (form.uf && !/^[A-Z]{2}$/.test(form.uf)) novosErros.uf = 'Informe a UF com 2 letras (ex.: GO)';
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    // Tag digitada e ainda não adicionada entra junto, para não se perder ao salvar.
    const tagsEnvio = novaTag.trim() && !tags.some((t) => t.toLowerCase() === novaTag.trim().toLowerCase())
      ? [...tags, novaTag.trim()]
      : tags;

    const dados = {
      nome: form.nome.trim(),
      telefone: telefoneParaApi(form.telefone),
      email: form.email.trim() || null,
      cpfCnpj: digitosDoc || null,
      cidade: form.cidade.trim() || null,
      uf: form.uf || null,
      tags: tagsEnvio,
    };

    setSalvando(true);
    try {
      const salvo = await (cliente ? atualizarCliente(cliente.id, dados) : criarCliente(dados));
      onSaved(salvo);
    } catch (err) {
      // "campos" da API: cada erro de validação vai abaixo do campo correspondente.
      const campos = err.detalhes?.campos ?? [];
      if (err.status === 409) {
        // CPF/CNPJ já cadastrado: a API devolve 409 sem "campos"; o erro vai abaixo do campo.
        setErros({ cpfCnpj: err.message });
      } else if (campos.length > 0) {
        setErros(Object.fromEntries(campos.map((c) => [c.campo.startsWith('tags') ? 'tags' : c.campo, c.mensagem])));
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
          <h2 style={styles.modalTitle}>{cliente ? 'Editar Cliente' : 'Novo Cliente'}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" style={styles.closeBtn}><X size={20} color="var(--texto-suave)" /></button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('nome')} style={styles.label}>Nome *</label>
            <input {...ligacao('nome')} name="nome" type="text" value={form.nome} onChange={handleChange} style={styles.input} />
            {campoErro('nome')}
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('telefone')} style={styles.label}>Telefone (WhatsApp) *</label>
              <input
                {...ligacao('telefone')} name="telefone" type="tel" inputMode="tel" placeholder="(62) 99999-8888"
                value={form.telefone} onChange={handleChange} style={styles.input}
              />
              {campoErro('telefone')}
            </div>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('email')} style={styles.label}>E-mail</label>
              <input {...ligacao('email')} name="email" type="text" inputMode="email" autoComplete="email" value={form.email} onChange={handleChange} style={styles.input} />
              {campoErro('email')}
            </div>
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('cpfCnpj')} style={styles.label}>CPF/CNPJ</label>
            <input {...ligacao('cpfCnpj')} name="cpfCnpj" type="text" inputMode="numeric" value={form.cpfCnpj} onChange={handleChange} style={styles.input} />
            {campoErro('cpfCnpj')}
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.inputGroup, flex: 3 }}>
              <label htmlFor={idCampo('cidade')} style={styles.label}>Cidade</label>
              <input {...ligacao('cidade')} name="cidade" type="text" value={form.cidade} onChange={handleChange} style={styles.input} />
              {campoErro('cidade')}
            </div>
            <div style={{ ...styles.inputGroup, flex: 1 }}>
              <label htmlFor={idCampo('uf')} style={styles.label}>UF</label>
              <select {...ligacao('uf')} name="uf" value={form.uf} onChange={handleChange} style={styles.input}>
                {/* Opção vazia só para o cliente antigo sem UF: a UF é opcional na API. */}
                {!form.uf && <option value="">—</option>}
                {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
              </select>
              {campoErro('uf')}
            </div>
          </div>

          <div style={styles.inputGroup}>
            <label htmlFor={idCampo('tags')} style={styles.label}>Tags</label>
            <div style={styles.tagsContainer}>
              {tags.map((tag) => (
                <span key={tag} style={styles.tagBadge}>
                  {tag}
                  <button
                    type="button"
                    onClick={() => setTags(tags.filter((t) => t !== tag))}
                    style={styles.tagRemover}
                    aria-label={`Remover a tag ${tag}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div style={styles.row}>
              <input
                {...ligacao('tags')} type="text" list="tags-existentes" placeholder="Digite uma tag e pressione Enter"
                value={novaTag} onChange={(e) => setNovaTag(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarTag(); } }}
                style={styles.input}
              />
              <datalist id="tags-existentes">
                {tagsExistentes.map((t) => <option key={t.id} value={t.nome} />)}
              </datalist>
              <button type="button" onClick={adicionarTag} style={styles.btnCancel}>Adicionar</button>
            </div>
            {campoErro('tags')}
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

const styles = {
  layoutWrapper: { display: 'flex', gap: '1.5rem', height: '100%', alignItems: 'flex-start' },
  mainContainer: { flex: 1, minWidth: 0 },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: 'clamp(30px, 3vw, 38px)', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.1 },
  subtitle: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },
  btnPrimary: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '42px', backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: 'none', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  toolbar: { display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1rem', flexWrap: 'wrap' },
  searchBox: { position: 'relative', flex: '1 1 250px', minWidth: 0 },
  searchIcon: { position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' },
  searchInput: { width: '100%', minHeight: '42px', padding: '0.5rem 1rem 0.5rem 2.5rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', backgroundColor: 'var(--campo)', color: 'var(--texto)', fontSize: '1rem', boxSizing: 'border-box' },
  toggle: { display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9375rem', color: 'var(--texto)', minHeight: '40px' },
  tagFilter: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' },
  chip: { display: 'inline-flex', alignItems: 'center', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: '9999px', fontSize: '0.875rem', color: 'var(--texto)', padding: 0, cursor: 'pointer' },
  chipAtivo: { backgroundColor: 'var(--indigo)', border: '1px solid var(--indigo)', color: 'var(--linho)' },
  chipNome: { background: 'none', border: 'none', color: 'inherit', fontSize: 'inherit', padding: '0.5rem 0.375rem 0.5rem 0.875rem', cursor: 'pointer' },
  chipX: { display: 'flex', alignItems: 'center', background: 'none', border: 'none', color: 'var(--texto-fraco)', padding: '0.5rem 0.625rem 0.5rem 0.25rem', cursor: 'pointer' },
  chipXAtivo: { color: 'var(--indigo-claro)' },

  tabelaCard: { backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-card)' },
  tabelaScroll: { overflowX: 'auto' },
  tabela: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '0.75rem 0.875rem', fontSize: '0.8125rem', fontWeight: '600', color: 'var(--texto-suave)', borderBottom: '1px solid var(--borda)', whiteSpace: 'nowrap' },
  tr: { cursor: 'pointer' },
  trSelecionada: { backgroundColor: 'var(--campo)', boxShadow: 'inset 3px 0 0 var(--indigo)' },
  td: { padding: '0.75rem 0.875rem', fontSize: '0.9375rem', color: 'var(--texto)', borderBottom: '1px solid #ece4d6', verticalAlign: 'middle' },
  clientName: { display: 'block', fontWeight: '600', color: 'var(--texto)' },
  clientPhone: { display: 'block', fontSize: '0.8125rem', color: 'var(--texto-suave)', marginTop: '0.125rem' },
  tagsContainer: { display: 'flex', gap: '0.375rem', flexWrap: 'wrap' },
  tagBadge: { display: 'inline-flex', alignItems: 'center', gap: '0.25rem', backgroundColor: '#e9e2d4', color: '#4a453d', padding: '0.2rem 0.5rem', borderRadius: '2px', fontSize: '0.8125rem', fontWeight: '500' },
  tagRemover: { display: 'flex', alignItems: 'center', background: 'none', border: 'none', color: 'inherit', padding: 0, cursor: 'pointer' },
  seloAberto: { display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', fontWeight: '600', color: 'var(--ocre-texto)', marginRight: '0.5rem', whiteSpace: 'nowrap' },
  bolinhaAberto: { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--ocre)' },
  badgeInativo: { display: 'inline-block', backgroundColor: 'var(--linho)', color: 'var(--texto-suave)', padding: '0.125rem 0.5rem', borderRadius: '2px', fontSize: '0.8125rem', fontWeight: '600' },
  acoesLinha: { display: 'inline-flex', gap: '0.5rem', justifyContent: 'flex-end' },
  btnWhatsApp: { display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '40px', backgroundColor: 'var(--papel)', color: 'var(--texto)', border: '1px solid var(--borda)', padding: '0 0.875rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' },
  btnReativar: { minHeight: '40px', backgroundColor: 'var(--musgo)', color: 'white', border: 'none', padding: '0 0.875rem', borderRadius: 'var(--raio-botao)', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer' },
  btnVerFicha: { minHeight: '40px', backgroundColor: 'transparent', color: 'var(--indigo-2)', border: 'none', padding: '0 0.5rem', fontSize: '0.9375rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' },
  emptyState: { textAlign: 'center', color: 'var(--texto-suave)', padding: '2rem 0', margin: 0 },
  alertError: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },
  alertOk: { backgroundColor: 'var(--musgo-fundo)', borderLeft: '3px solid var(--musgo)', color: 'var(--musgo)', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },

  // Modal
  modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(31, 47, 88, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '1rem' },
  modalCard: { backgroundColor: 'var(--papel)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-modal)', width: '100%', maxWidth: '560px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' },
  modalTitle: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: 0 },
  closeBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', background: 'none', border: 'none', cursor: 'pointer', padding: 0 },
  form: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  row: { display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' },
  label: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto)' },
  input: { minHeight: '42px', padding: '0.55rem 0.75rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', backgroundColor: 'var(--campo)', color: 'var(--texto)', fontSize: '1rem', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' },
  fieldError: { color: 'var(--vinho)', fontSize: '0.8125rem', margin: 0 },
  modalFooter: { display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' },
  btnCancel: { minHeight: '42px', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', color: 'var(--texto)', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600', whiteSpace: 'nowrap' },
  btnSubmit: { minHeight: '42px', backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: 'none', padding: '0 1.5rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
};
