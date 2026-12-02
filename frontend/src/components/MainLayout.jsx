import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';
import LogoConnect from './LogoConnect';
import '../responsivo.css';

export default function MainLayout() {
  const { pathname } = useLocation();
  // Gaveta do menu no celular (DESIGN 6.4.1). Guarda a rota em que foi aberta: ao trocar de rota ela deixa de valer
  // e a gaveta fecha sozinha.
  const [abertoEm, setAbertoEm] = useState(null);
  const menuAberto = abertoEm === pathname;
  const fecharMenu = () => setAbertoEm(null);

  // Gaveta aberta: Esc fecha e o body não rola (a classe só tem efeito no celular, ver responsivo.css).
  useEffect(() => {
    if (!menuAberto) return undefined;
    const aoTeclar = (evento) => {
      if (evento.key === 'Escape') setAbertoEm(null);
    };
    document.addEventListener('keydown', aoTeclar);
    document.body.classList.add('menu-aberto');
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.body.classList.remove('menu-aberto');
    };
  }, [menuAberto]);

  return (
    // Fundo transparente: o linho com a trama sutil vem do body (index.css).
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Barra superior: só aparece no celular */}
      <header className="topo-celular">
        <button
          type="button"
          className="topo-menu"
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
          aria-controls="menu-lateral"
          onClick={() => setAbertoEm(pathname)}
        >
          <Menu size={24} />
        </button>
        <LogoConnect tamanho={34} />
        <span className="topo-nome">Connect <em>CRM</em></span>
      </header>

      <Sidebar aberto={menuAberto} onFechar={fecharMenu} />

      {/* Área principal: minWidth 0 deixa o conteúdo encolher e as tabelas rolarem por dentro. */}
      <main className="conteudo-principal" style={{ flex: 1, minWidth: 0, padding: '30px clamp(18px, 3vw, 40px) 56px' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
