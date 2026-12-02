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
import './Sidebar.css';

export default function Sidebar() {
  const navigate = useNavigate();
  const { sair } = useAuth();

  const handleLogout = () => {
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
    <aside className="lateral">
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
            className={({ isActive }) => `lateral-item${isActive ? ' lateral-item--ativo' : ''}`}
          >
            <item.icon size={19} className="lateral-icone" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="lateral-rodape">
        <p className="lateral-empresa">LR Representações</p>
        <button onClick={handleLogout} className="lateral-sair">
          <LogOut size={17} className="lateral-icone" />
          Sair
        </button>
      </div>
    </aside>
  );
}
