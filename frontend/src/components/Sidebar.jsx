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
  LogOut,
} from 'lucide-react';

import LogoConnect from './LogoConnect';
import { useConfirmacao } from './useConfirmacao';
import './Sidebar.css';

// "aberto" e "onFechar" controlam a gaveta do celular (o estado fica no MainLayout).
export default function Sidebar({ aberto = false, onFechar = () => {} }) {
  const navigate = useNavigate();
  const { sair } = useAuth();
  const { confirmar, dialogo } = useConfirmacao();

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
  ];

  return (
    <>
    {/* Fundo escuro da gaveta (só no celular): clicar nele fecha o menu */}
    <div className={`lateral-fundo${aberto ? ' lateral-fundo--aberto' : ''}`} onClick={onFechar} aria-hidden="true" />
    <aside id="menu-lateral" className={`lateral${aberto ? ' lateral--aberta' : ''}`}>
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
