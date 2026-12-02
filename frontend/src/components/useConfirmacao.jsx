import { useCallback, useRef, useState } from 'react';
import CaixaConfirmacao from './CaixaConfirmacao';

// Confirmação dentro do sistema, no lugar da caixa de confirmação do navegador.
// Uso:
//   const { confirmar, dialogo } = useConfirmacao();
//   if (!(await confirmar({ titulo, mensagem, destrutivo: true }))) return;   // resolve true (Confirmar) ou false
//   ... e renderizar {dialogo} no JSX do componente.
// "destrutivo" pinta o botão Confirmar em vinho (cancelar pedido, desativar, excluir); o resto usa o índigo.
export function useConfirmacao() {
  const [pedido, setPedido] = useState(null); // { titulo, mensagem, destrutivo } enquanto a caixa está aberta
  const resolver = useRef(null);
  const abertoPor = useRef(null);

  const confirmar = useCallback((opcoes) => new Promise((resolve) => {
    resolver.current?.(false); // uma pergunta nova cancela a anterior, se houver
    abertoPor.current = document.activeElement;
    resolver.current = resolve;
    setPedido(opcoes);
  }), []);

  const responder = (resposta) => {
    const resolve = resolver.current;
    resolver.current = null;
    setPedido(null);
    // Ao fechar, o foco volta ao elemento que abriu a caixa (se ele ainda existe na tela).
    const quemAbriu = abertoPor.current;
    abertoPor.current = null;
    setTimeout(() => { if (quemAbriu?.isConnected) quemAbriu.focus(); }, 0);
    resolve?.(resposta);
  };

  const dialogo = pedido ? <CaixaConfirmacao {...pedido} aoResponder={responder} /> : null;
  return { confirmar, dialogo };
}
