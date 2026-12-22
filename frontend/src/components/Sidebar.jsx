import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  LayoutDashboard,
  Users,
  Filter,
  BookOpen,
  Package,
  FilePlus,
  History,
  Building2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

import LogoConnect from './LogoConnect';
import { useConfirmacao } from './useConfirmacao';
import './Sidebar.css';

// No computador o menu pode ficar recolhido (só ícones); a escolha é lembrada entre visitas.
// O localStorage pode estar indisponível (navegação privada, site bloqueado): então não guarda e usa o menu aberto.
const CHAVE_MENU_RECOLHIDO = 'connect-crm:menu-recolhido';

function lerMenuRecolhido() {
  try {
    return localStorage.getItem(CHAVE_MENU_RECOLHIDO) === '1';
  } catch {
    return false;
  }
}

function gravarMenuRecolhido(recolhido) {
  try {
    localStorage.setItem(CHAVE_MENU_RECOLHIDO, recolhido ? '1' : '0');
  } catch {
    // sem armazenamento: a escolha vale só até recarregar a página
  }
}

// "aberto" e "onFechar" controlam a gaveta do celular (o estado fica no MainLayout).
export default function Sidebar({ aberto = false, onFechar = () => {} }) {
  const navigate = useNavigate();
  const { sair } = useAuth();
  const { confirmar, dialogo } = useConfirmacao();
  const [recolhido, setRecolhido] = useState(lerMenuRecolhido);

  const alternarMenu = () => {
    const novo = !recolhido;
    setRecolhido(novo);
    gravarMenuRecolhido(novo);
  };

  // Sair pede confirmação (caixa do sistema, não destrutiva). Cancelar, Esc ou clique fora mantêm a sessão.
  const handleLogout = async () => {
    const confirmado = await confirmar({
      titulo: 'Sair do sistema?',
      mensagem: 'Você vai precisar entrar de novo para continuar.',
      rotuloConfirmar: 'Sair',
    });
    if (!confirmado) return;
    sair();
    navigate('/login');
  };

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/clientes', label: 'Clientes', icon: Users },
    { path: '/funil', label: 'Funil', icon: Filter },
    { path: '/catalogo', label: 'Catálogo', icon: BookOpen },
    { path: '/estoque', label: 'Estoque', icon: Package },
    { path: '/novo-pedido', label: 'Novo Pedido', icon: FilePlus },
    { path: '/historico-vendas', label: 'Histórico de Vendas', icon: History },
    { path: '/empresa', label: 'Empresa', icon: Building2 },
  ];

  return (
    <>
    {/* Fundo escuro da gaveta (só no celular): clicar nele fecha o menu */}
    <div className={`lateral-fundo${aberto ? ' lateral-fundo--aberto' : ''}`} onClick={onFechar} aria-hidden="true" />
    <aside id="menu-lateral" className={`lateral${aberto ? ' lateral--aberta' : ''}${recolhido ? ' lateral--recolhida' : ''}`}>
      <div className="lateral-marca">
        <LogoConnect tamanho={44} />
        <span>Connect <em>CRM</em></span>
      </div>
      <div className="ourela lateral-ourela" aria-hidden="true" />

      <nav className="lateral-menu" aria-label="Menu principal">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onFechar}
            aria-label={item.label}
            title={item.label}
            className={({ isActive }) => `lateral-item${isActive ? ' lateral-item--ativo' : ''}`}
          >
            <item.icon size={19} className="lateral-icone" />
            <span className="lateral-rotulo">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="lateral-rodape">
        <p className="lateral-empresa">LR Representações</p>
        {/* Só aparece a partir de 1024 px (Sidebar.css) */}
        <button
          type="button"
          onClick={alternarMenu}
          className="lateral-recolher"
          aria-expanded={!recolhido}
          aria-controls="menu-lateral"
          aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
          title={recolhido ? 'Expandir menu' : 'Recolher menu'}
        >
          {/* Ícone do painel lateral: PanelLeftClose recolhe o menu e PanelLeftOpen expande (o Sair usa LogOut) */}
          {recolhido
            ? <PanelLeftOpen size={17} className="lateral-icone" />
            : <PanelLeftClose size={17} className="lateral-icone" />}
          <span className="lateral-recolher-rotulo">{recolhido ? 'Expandir menu' : 'Recolher menu'}</span>
        </button>
        <button onClick={handleLogout} className="lateral-sair" aria-label="Sair" title="Sair">
          <LogOut size={17} className="lateral-icone" />
          <span className="lateral-sair-rotulo">Sair</span>
        </button>
      </div>
    </aside>
    {/* A caixa fica fora do menu; a classe aplica a "folha de baixo" no celular (responsivo.css) */}
    {dialogo && <div className="confirmacao-lateral">{dialogo}</div>}
    </>
  );
}
