import { useState } from 'react';
import { Link } from 'react-router-dom';
import LogoConnect from '../components/LogoConnect';

// Aviso honesto (avaliação heurística, R1): nesta versão não existe envio de e-mail, então a tela não pode
// prometer um link. É a mesma resposta para qualquer e-mail informado, cadastrado ou não, e não revela quais existem.
const MENSAGEM_PADRAO = 'Nesta versão do sistema não há envio de e-mail. Para redefinir a senha, fale com o responsável pelo sistema.';
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Plano B do RF-002 (decisão de 03/11): só a tela e o aviso. Não há envio real de e-mail
// nem chamada à API; o envio do link e a criação de senha nova ficam para versões futuras.
export default function RecuperarSenha() {
  const [email, setEmail] = useState('');
  const [erroEmail, setErroEmail] = useState('');
  const [mensagem, setMensagem] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setMensagem('');
    const valor = email.trim();
    if (!valor) {
      setErroEmail('Informe o e-mail');
      return;
    }
    if (!FORMATO_EMAIL.test(valor)) {
      setErroEmail('Informe um e-mail válido');
      return;
    }
    setErroEmail('');
    setMensagem(MENSAGEM_PADRAO);
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          {/* Sobre o fundo claro do card, a logo usa a versão índigo (Apêndice B do DESIGN). */}
          <LogoConnect tamanho={56} cor="#1f2f58" furos="#f8f5ef" />
          <h1 style={styles.title}>Connect CRM</h1>
          <p style={styles.subtitle}>LR Representações</p>
        </div>

        <h2 style={styles.cardTitle}>Esqueci minha senha</h2>
        <p style={styles.cardSubtitle}>Informe o e-mail da sua conta</p>

        <form onSubmit={handleSubmit} noValidate style={styles.form}>
          <div style={styles.inputGroup}>
            <label htmlFor="recuperar-email" style={styles.label}>E-mail</label>
            <input
              id="recuperar-email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setErroEmail(''); setMensagem(''); }}
              style={{ ...styles.input, ...(erroEmail ? styles.inputErro : {}) }}
              aria-invalid={Boolean(erroEmail)}
              aria-describedby={erroEmail ? 'recuperar-email-erro' : undefined}
            />
            {erroEmail && <span id="recuperar-email-erro" role="alert" style={styles.erroCampo}>{erroEmail}</span>}
          </div>

          {mensagem && <p role="status" style={styles.aviso}>{mensagem}</p>}

          <button type="submit" style={styles.submitButton}>Enviar link</button>
        </form>

        <div style={styles.voltar}>
          <Link to="/login" style={styles.link}>Voltar para o login</Link>
        </div>
      </div>

      <p style={styles.footer}>© {new Date().getFullYear()} Connect CRM · LR Representações</p>
    </div>
  );
}

// Mesmo visual da tela de login: fundo índigo e card de papel (DESIGN 7.2).
const styles = {
  container: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px 16px', backgroundColor: 'var(--indigo)', fontFamily: 'var(--fonte-texto)' },
  header: { textAlign: 'center', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  title: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.75rem', fontWeight: '600', color: 'var(--indigo)', margin: '0.5rem 0 0.25rem 0' },
  subtitle: { fontSize: '0.875rem', color: 'var(--texto-suave)', margin: 0 },
  card: { backgroundColor: 'var(--papel)', padding: '2.5rem', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-modal)', width: '100%', maxWidth: '420px', boxSizing: 'border-box' },
  cardTitle: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.5rem 0' },
  cardSubtitle: { fontSize: '0.9375rem', color: 'var(--texto-suave)', margin: '0 0 1.5rem 0' },
  form: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  label: { fontSize: '0.875rem', fontWeight: '600', color: 'var(--texto)' },
  input: { height: '46px', padding: '0 1rem', border: '1px solid var(--borda)', borderRadius: 'var(--raio-botao)', fontSize: '1rem', backgroundColor: 'var(--campo)', color: 'var(--texto)' },
  inputErro: { border: '1px solid var(--vinho)' },
  erroCampo: { color: 'var(--vinho)', fontSize: '0.8125rem' },
  // Aviso (não é sucesso): ocre, com o texto na cor normal
  aviso: { backgroundColor: 'var(--ocre-fundo)', borderLeft: '3px solid var(--ocre)', color: 'var(--texto)', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', margin: 0 },
  submitButton: { backgroundColor: 'var(--vinho)', color: 'var(--linho)', minHeight: '46px', padding: '0.75rem', borderRadius: 'var(--raio-botao)', border: 'none', fontSize: '1rem', fontWeight: '600', cursor: 'pointer' },
  voltar: { marginTop: '1.25rem', textAlign: 'center' },
  link: { color: 'var(--indigo-2)', fontSize: '0.9375rem', textDecoration: 'underline', textUnderlineOffset: '3px' },
  footer: { marginTop: '2rem', fontSize: '0.875rem', color: 'var(--indigo-claro)' },
};
