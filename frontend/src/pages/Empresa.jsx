import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useConfirmacao } from '../components/useConfirmacao';
import {
  buscarEmpresa,
  salvarEmpresa,
  enviarLogoEmpresa,
  removerLogoEmpresa,
  buscarLogoEmpresa,
} from '../services/empresa';
import { mascararCnpj, mascararTelefone, soDigitos, telefoneParaApi, telefoneParaCampo } from '../utils/formatadores';

const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];

// Mesmos limites da API: PNG ou JPEG, até 1 MB e 2000 x 2000 px. A API confere de novo pelos bytes do arquivo.
const LIMITE_LOGO_BYTES = 1024 * 1024;
const LIMITE_LOGO_LADO = 2000;

const paraFormulario = (e) => ({
  nome: e.nome ?? '',
  cnpj: mascararCnpj(e.cnpj),
  telefone: e.telefone ? telefoneParaCampo(e.telefone) : '',
  email: e.email ?? '',
  cidade: e.cidade ?? '',
  uf: e.uf ?? '',
});

// Reconhece PNG ou JPEG pelos primeiros bytes (o nome e o tipo informados pelo navegador não valem).
async function lerFormato(arquivo) {
  const b = new Uint8Array(await arquivo.slice(0, 8).arrayBuffer());
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  return null;
}

function lerDimensoes(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ largura: img.naturalWidth, altura: img.naturalHeight });
    img.onerror = () => reject(new Error('Não foi possível ler a imagem da logo: envie outro arquivo'));
    img.src = url;
  });
}

// Confere o arquivo antes de enviar; devolve a mensagem de erro ou null se está tudo certo.
async function validarLogo(arquivo, url) {
  if (arquivo.size === 0) return 'Envie um arquivo de logo';
  if ((await lerFormato(arquivo)) === null) return 'Formato de logo não aceito: envie uma imagem PNG ou JPEG';
  if (arquivo.size > LIMITE_LOGO_BYTES) return 'A logo pode ter no máximo 1 MB';
  try {
    const { largura, altura } = await lerDimensoes(url);
    if (largura > LIMITE_LOGO_LADO || altura > LIMITE_LOGO_LADO) {
      return `A logo pode ter no máximo 2000 x 2000 pixels (a sua tem ${largura} x ${altura})`;
    }
  } catch (err) {
    return err.message;
  }
  return null;
}

export default function Empresa() {
  const [form, setForm] = useState(paraFormulario({}));
  const [empresa, setEmpresa] = useState(null); // resposta da API; null enquanto carrega
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);

  // Logo gravada (endereço temporário do Blob) e logo escolhida que ainda não foi enviada.
  const [logoCarregada, setLogoCarregada] = useState(null);
  const [escolhida, setEscolhida] = useState(null); // { arquivo, url }
  const [erroLogo, setErroLogo] = useState('');
  const [avisoLogo, setAvisoLogo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const inputArquivo = useRef(null);
  const { confirmar, dialogo } = useConfirmacao();

  const idForm = useId();
  const idCampo = (nome) => `${idForm}-${nome}`;

  // Os estados iniciais já são "carregando" e "sem erro"; o botão "Tentar de novo" os refaz antes de buscar.
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    buscarEmpresa()
      .then((dados) => {
        if (cancelado) return;
        setEmpresa(dados);
        setForm(paraFormulario(dados));
      })
      .catch((err) => { if (!cancelado) setErroCarga(err.message); })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, [tentativa]);

  const tentarDeNovo = () => {
    setErroCarga('');
    setCarregando(true);
    setTentativa((n) => n + 1);
  };

  // A empresa já existe quando tem nome: só então a API aceita a logo.
  const empresaSalva = Boolean(empresa?.nome);
  const logoAtualizadaEm = empresa?.logoAtualizadaEm ?? null;

  // Busca a logo gravada (com o token) sempre que ela muda; o Blob antigo é liberado ao trocar ou sair da tela.
  // "chave" diz a que versão da logo o endereço pertence, então uma logo removida deixa de aparecer sem precisar limpar o estado.
  useEffect(() => {
    if (!logoAtualizadaEm) return undefined;
    let cancelado = false;
    let criada = null;
    buscarLogoEmpresa()
      .then((blob) => {
        if (cancelado) return;
        criada = URL.createObjectURL(blob);
        setLogoCarregada({ chave: logoAtualizadaEm, url: criada });
      })
      .catch((err) => { if (!cancelado) setErroLogo(err.message); });
    return () => {
      cancelado = true;
      if (criada) URL.revokeObjectURL(criada);
    };
  }, [logoAtualizadaEm]);
  const logoUrl = logoAtualizadaEm && logoCarregada?.chave === logoAtualizadaEm ? logoCarregada.url : null;

  // Libera a prévia local ao trocá-la ou ao sair da tela.
  useEffect(() => () => { if (escolhida) URL.revokeObjectURL(escolhida.url); }, [escolhida]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const novo = name === 'cnpj' ? mascararCnpj(value) : name === 'telefone' ? mascararTelefone(value) : value;
    setForm((atual) => ({ ...atual, [name]: novo }));
    setErros((atual) => ({ ...atual, [name]: undefined }));
    setAviso('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErroGeral('');
    setAviso('');

    const novosErros = {};
    if (!form.nome.trim()) novosErros.nome = 'O nome é obrigatório';
    const digitosCnpj = soDigitos(form.cnpj);
    if (digitosCnpj && digitosCnpj.length !== 14) novosErros.cnpj = 'O CNPJ deve ter 14 dígitos';
    const digitosTel = soDigitos(form.telefone);
    if (digitosTel && (digitosTel.length < 10 || digitosTel.length > 11)) {
      novosErros.telefone = 'Informe o DDD e o número (ex.: (62) 99999-8888)';
    }
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) novosErros.email = 'Informe um e-mail válido';
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      return;
    }

    // Campo opcional em branco vai como null: o PUT troca todos os campos de uma vez.
    const dados = {
      nome: form.nome.trim(),
      cnpj: digitosCnpj || null,
      telefone: digitosTel ? telefoneParaApi(form.telefone) : null,
      email: form.email.trim() || null,
      cidade: form.cidade.trim() || null,
      uf: form.uf || null,
    };

    setSalvando(true);
    try {
      const salva = await salvarEmpresa(dados);
      setEmpresa(salva);
      setForm(paraFormulario(salva));
      setAviso('Dados da empresa salvos.');
    } catch (err) {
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

  const escolherLogo = async (e) => {
    const arquivo = e.target.files?.[0];
    if (inputArquivo.current) inputArquivo.current.value = '';
    if (!arquivo) return;
    setErroLogo('');
    setAvisoLogo('');
    const url = URL.createObjectURL(arquivo);
    const erro = await validarLogo(arquivo, url);
    if (erro) {
      URL.revokeObjectURL(url);
      setEscolhida(null);
      setErroLogo(erro);
      return;
    }
    setEscolhida({ arquivo, url });
  };

  const enviarLogo = async () => {
    if (!escolhida) return;
    setEnviando(true);
    setErroLogo('');
    try {
      setEmpresa(await enviarLogoEmpresa(escolhida.arquivo));
      setEscolhida(null);
      setAvisoLogo('Logo salva.');
    } catch (err) {
      setErroLogo(err.message);
    } finally {
      setEnviando(false);
    }
  };

  const removerLogo = async () => {
    const confirmado = await confirmar({
      titulo: 'Remover a logo?',
      mensagem: 'O PDF do pedido deixa de mostrar a logo. Você pode enviar outra quando quiser.',
      rotuloConfirmar: 'Remover',
      destrutivo: true,
    });
    if (!confirmado) return;
    setErroLogo('');
    try {
      await removerLogoEmpresa();
      setEmpresa((atual) => ({ ...atual, logoAtualizadaEm: null }));
      setAvisoLogo('Logo removida.');
    } catch (err) {
      setErroLogo(err.message);
    }
  };

  const ligacao = (nome) => ({
    id: idCampo(nome),
    name: nome,
    'aria-invalid': Boolean(erros[nome]),
    'aria-describedby': erros[nome] ? idCampo(`${nome}-erro`) : undefined,
    value: form[nome],
    onChange: handleChange,
    style: styles.input,
  });
  const campoErro = (nome) => erros[nome] && <p id={idCampo(`${nome}-erro`)} role="alert" style={styles.fieldError}>{erros[nome]}</p>;

  const mostrada = escolhida?.url ?? logoUrl;
  const temLogo = Boolean(mostrada);

  return (
    <div>
      {dialogo}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Empresa</h1>
          <p style={styles.subtitle}>Os dados e a logo que aparecem no cabeçalho do PDF do pedido.</p>
        </div>
      </div>

      {erroCarga && (
        <div role="alert" style={styles.alertError}>
          {erroCarga} <button type="button" onClick={tentarDeNovo} style={styles.btnLink}>Tentar de novo</button>
        </div>
      )}

      {carregando ? (
        <p style={styles.subtitle}>Carregando...</p>
      ) : !erroCarga && (
        <div className="empresa-grade" style={styles.grade}>
          <form onSubmit={handleSubmit} noValidate style={styles.cartao} aria-label="Dados da empresa">
            <h2 style={styles.secao}>Dados da empresa</h2>

            <div style={styles.inputGroup}>
              <label htmlFor={idCampo('nome')} style={styles.label}>Nome *</label>
              <input {...ligacao('nome')} type="text" maxLength={150} autoComplete="organization" />
              {campoErro('nome')}
            </div>

            <div style={styles.row}>
              <div style={styles.metade}>
                <label htmlFor={idCampo('cnpj')} style={styles.label}>CNPJ</label>
                <input {...ligacao('cnpj')} type="text" inputMode="numeric" placeholder="00.000.000/0000-00" />
                {campoErro('cnpj')}
              </div>
              <div style={styles.metade}>
                <label htmlFor={idCampo('telefone')} style={styles.label}>Telefone</label>
                <input {...ligacao('telefone')} type="tel" inputMode="tel" placeholder="(62) 99999-8888" autoComplete="tel-national" />
                {campoErro('telefone')}
              </div>
            </div>

            <div style={styles.inputGroup}>
              <label htmlFor={idCampo('email')} style={styles.label}>E-mail</label>
              <input {...ligacao('email')} type="text" inputMode="email" maxLength={150} autoComplete="email" />
              {campoErro('email')}
            </div>

            <div style={styles.row}>
              <div style={{ ...styles.metade, flex: '3 1 200px' }}>
                <label htmlFor={idCampo('cidade')} style={styles.label}>Cidade</label>
                <input {...ligacao('cidade')} type="text" maxLength={100} />
                {campoErro('cidade')}
              </div>
              <div style={{ ...styles.metade, flex: '1 1 90px' }}>
                <label htmlFor={idCampo('uf')} style={styles.label}>UF</label>
                <select {...ligacao('uf')}>
                  <option value="">—</option>
                  {UFS.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
                </select>
                {campoErro('uf')}
              </div>
            </div>

            {erroGeral && <p role="alert" style={styles.fieldError}>{erroGeral}</p>}
            {aviso && <div role="status" style={styles.alertOk}>{aviso}</div>}

            <div>
              <button type="submit" disabled={salvando} className="btn-principal-pagina" style={styles.btnSubmit}>
                {salvando ? 'Salvando...' : 'Salvar dados'}
              </button>
            </div>
          </form>

          <section style={styles.cartao} aria-label="Logo da empresa">
            <h2 style={styles.secao}>Logo</h2>
            <p style={styles.ajuda}>PNG ou JPEG, até 1 MB e 2000 x 2000 pixels. O fundo transparente é mantido.</p>
            <p style={styles.ajuda}>
              Para o PDF do pedido ficar com o fundo limpo, prefira PNG com fundo transparente. O JPEG não tem
              transparência e aparece com o fundo da imagem.
            </p>

            {!empresaSalva && (
              <p role="note" style={styles.alertInfo}>Salve os dados da empresa primeiro: a logo fica ligada a eles.</p>
            )}

            <div style={styles.quadroLogo} data-testid="previa-logo">
              {temLogo
                ? <img src={mostrada} alt={escolhida ? 'Prévia da nova logo' : 'Logo da empresa'} style={styles.imagemLogo} />
                : <span style={styles.semLogo}>Sem logo</span>}
            </div>
            {escolhida && <p style={styles.ajuda}>Prévia da nova logo. Ela só vale depois de enviada.</p>}

            <input
              ref={inputArquivo} id={idCampo('logo')} type="file" accept="image/png,image/jpeg"
              onChange={escolherLogo} disabled={!empresaSalva || enviando} style={styles.arquivoOculto}
              aria-label="Escolher arquivo da logo"
            />
            <div style={styles.acoes}>
              {escolhida ? (
                <>
                  <button type="button" onClick={enviarLogo} disabled={enviando} style={styles.btnSubmit}>
                    {enviando ? 'Enviando...' : 'Enviar logo'}
                  </button>
                  <button type="button" onClick={() => setEscolhida(null)} disabled={enviando} style={styles.btnCancel}>Cancelar</button>
                </>
              ) : (
                <>
                  <button
                    type="button" onClick={() => inputArquivo.current?.click()} disabled={!empresaSalva}
                    style={{ ...styles.btnCancel, ...(empresaSalva ? {} : styles.desativado) }}
                  >
                    <ImagePlus size={18} /> {logoUrl ? 'Trocar logo' : 'Escolher logo'}
                  </button>
                  {logoAtualizadaEm && (
                    <button type="button" onClick={removerLogo} style={styles.btnPerigo}>
                      <Trash2 size={18} /> Remover logo
                    </button>
                  )}
                </>
              )}
            </div>
            {erroLogo && <p role="alert" style={styles.fieldError}>{erroLogo}</p>}
            {avisoLogo && <div role="status" style={styles.alertOk}>{avisoLogo}</div>}
          </section>
        </div>
      )}
    </div>
  );
}

// Fundo xadrez claro: deixa à vista o que é transparente na logo.
const XADREZ = 'repeating-conic-gradient(#e9e4da 0% 25%, #faf7f1 0% 50%) 50% / 16px 16px';

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: 'clamp(30px, 3vw, 38px)', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.25rem 0', lineHeight: 1.1 },
  subtitle: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: 0 },
  grade: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '1.5rem', alignItems: 'start' },
  cartao: { display: 'flex', flexDirection: 'column', gap: '1.125rem', padding: '1.25rem', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', minWidth: 0 },
  secao: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.25rem', fontWeight: '600', color: 'var(--texto)', margin: 0 },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  row: { display: 'flex', gap: '1rem', flexWrap: 'wrap' },
  metade: { display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: '1 1 200px', minWidth: 0 },
  label: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto)' },
  input: { minHeight: '42px', padding: '0.55rem 0.75rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', backgroundColor: 'var(--campo)', color: 'var(--texto)', fontSize: '1rem', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' },
  fieldError: { color: 'var(--vinho)', fontSize: '0.8125rem', margin: 0 },
  ajuda: { color: 'var(--texto-suave)', fontSize: '0.8125rem', margin: 0 },
  btnSubmit: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '42px', backgroundColor: 'var(--indigo)', color: 'var(--linho)', border: 'none', padding: '0 1.5rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
  btnCancel: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '42px', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', color: 'var(--texto)', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
  btnPerigo: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '42px', backgroundColor: 'var(--papel)', border: '1px solid var(--vinho)', color: 'var(--vinho)', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
  btnLink: { background: 'none', border: 'none', color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit', padding: 0 },
  desativado: { opacity: 0.55, cursor: 'not-allowed' },
  acoes: { display: 'flex', gap: '0.75rem', flexWrap: 'wrap' },
  arquivoOculto: { display: 'none' },
  quadroLogo: { display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '160px', padding: '0.75rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', background: XADREZ },
  imagemLogo: { maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', display: 'block' },
  semLogo: { color: 'var(--texto-suave)', fontSize: '0.9375rem', backgroundColor: 'var(--papel)', padding: '0.25rem 0.75rem', borderRadius: '2px' },
  alertError: { backgroundColor: 'var(--vinho-fundo)', borderLeft: '3px solid var(--vinho)', color: '#5a1d28', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', marginBottom: '1rem' },
  alertOk: { backgroundColor: 'var(--musgo-fundo)', borderLeft: '3px solid var(--musgo)', color: 'var(--musgo)', padding: '0.625rem 0.875rem', fontSize: '0.9375rem' },
  alertInfo: { backgroundColor: 'var(--campo)', borderLeft: '3px solid var(--ocre)', color: 'var(--texto)', padding: '0.625rem 0.875rem', fontSize: '0.875rem', margin: 0 },
};
