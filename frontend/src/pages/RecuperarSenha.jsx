import { Link } from 'react-router-dom';
import LogoConnect from '../components/LogoConnect';

// Aviso honesto (avaliação heurística, R1): nesta versão não existe envio de e-mail, então a tela não pede
// e-mail nem promete link; mostra sempre o mesmo aviso e leva de volta ao login.
const AVISO = 'Nesta versão do sistema não há envio de e-mail. Para redefinir a senha, fale com o responsável pelo sistema.';

// Plano B do RF-002 (decisão de 03/11): só a tela e o aviso, sem chamada à API.
export default function RecuperarSenha() {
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
        <p role="status" style={styles.aviso}>{AVISO}</p>

        <div style={styles.voltar}>
          <Link to="/login" style={styles.botaoVoltar}>Voltar ao login</Link>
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
  // Aviso (não é sucesso): ocre, com o texto na cor normal
  aviso: { backgroundColor: 'var(--ocre-fundo)', borderLeft: '3px solid var(--ocre)', color: 'var(--texto)', padding: '0.625rem 0.875rem', fontSize: '0.9375rem', margin: 0 },
  voltar: { marginTop: '1.5rem', display: 'flex' },
  botaoVoltar: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--vinho)', color: 'var(--linho)', minHeight: '46px', padding: '0.75rem', borderRadius: 'var(--raio-botao)', fontSize: '1rem', fontWeight: '600', textDecoration: 'none', boxSizing: 'border-box' },
  footer: { marginTop: '2rem', fontSize: '0.875rem', color: 'var(--indigo-claro)' },
};
