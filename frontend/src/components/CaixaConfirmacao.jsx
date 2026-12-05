import { useEffect, useId, useRef } from 'react';

// Caixa de confirmação dentro do sistema (mesmo visual dos modais). É usada pelo hook useConfirmacao.
// "destrutivo" pinta o botão de confirmar em vinho; o resto usa o índigo.
// "rotuloConfirmar" troca o texto do botão de confirmar (padrão: "Confirmar"; no Sair é "Sair").
export default function CaixaConfirmacao({ titulo, mensagem, destrutivo = false, rotuloConfirmar = 'Confirmar', aoResponder }) {
  const idTitulo = useId();
  const idTexto = useId();
  const cancelarRef = useRef(null);
  const confirmarRef = useRef(null);

  // O foco começa no botão "Cancelar": Enter sem querer nunca confirma.
  // Esc cancela e Tab fica preso dentro da caixa (são só dois botões), mesmo que o foco tenha saído dela.
  useEffect(() => {
    cancelarRef.current?.focus();
    const aoTeclar = (evento) => {
      if (evento.key === 'Escape') {
        evento.stopPropagation();
        aoResponder(false);
      } else if (evento.key === 'Tab') {
        evento.preventDefault();
        const alvos = [cancelarRef.current, confirmarRef.current];
        const atual = alvos.indexOf(document.activeElement);
        const proximo = evento.shiftKey ? (atual <= 0 ? alvos.length - 1 : atual - 1) : (atual === alvos.length - 1 ? 0 : atual + 1);
        alvos[proximo].focus();
      }
    };
    document.addEventListener('keydown', aoTeclar, true);
    return () => document.removeEventListener('keydown', aoTeclar, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- aoResponder só resolve a promessa: a versão do primeiro render basta
  }, []);

  return (
    // Clicar fora da caixa cancela. As classes modal-* viram "folha de baixo" no celular (responsivo.css).
    <div
      className="modal-fundo"
      style={estilos.fundo}
      onClick={(evento) => { if (evento.target === evento.currentTarget) aoResponder(false); }}
    >
      <div
        className="modal-folha"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idTexto}
        style={estilos.caixa}
      >
        <h2 id={idTitulo} style={estilos.titulo}>{titulo}</h2>
        <p id={idTexto} style={estilos.texto}>{mensagem}</p>
        <div className="modal-rodape" style={estilos.rodape}>
          <button ref={cancelarRef} type="button" onClick={() => aoResponder(false)} style={estilos.btnCancelar}>Cancelar</button>
          <button
            ref={confirmarRef}
            type="button"
            onClick={() => aoResponder(true)}
            style={{ ...estilos.btnConfirmar, backgroundColor: destrutivo ? 'var(--vinho)' : 'var(--indigo)' }}
          >
            {rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}

const estilos = {
  fundo: { position: 'fixed', inset: 0, backgroundColor: 'rgba(31, 47, 88, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 70, padding: '1rem' },
  caixa: { backgroundColor: 'var(--papel)', borderRadius: 'var(--raio)', boxShadow: 'var(--sombra-modal)', width: '100%', maxWidth: '440px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column' },
  titulo: { fontFamily: 'var(--fonte-titulo)', fontSize: '1.5rem', fontWeight: '600', color: 'var(--texto)', margin: '0 0 0.75rem 0' },
  texto: { fontSize: '1rem', color: 'var(--texto)', lineHeight: 1.5, margin: 0, overflowWrap: 'anywhere' },
  rodape: { display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.5rem' },
  btnCancelar: { minHeight: '42px', backgroundColor: 'var(--papel)', border: '1px solid var(--borda)', color: 'var(--texto)', padding: '0 1.125rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
  btnConfirmar: { minHeight: '42px', color: 'var(--linho)', border: 'none', padding: '0 1.5rem', borderRadius: 'var(--raio-botao)', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: '600' },
};
