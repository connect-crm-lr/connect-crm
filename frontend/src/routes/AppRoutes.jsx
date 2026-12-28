import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import RotaProtegida from '../components/RotaProtegida';
import Login from '../pages/Login';
import RecuperarSenha from '../pages/RecuperarSenha';
import Apresentacao from '../pages/Apresentacao';
import Dashboard from '../pages/Dashboard';
import Clientes from '../pages/Clientes';
import Funil from '../pages/Funil';
import Estoque from '../pages/Estoque';
import Catalogo from '../pages/Catalogo';
import NovoPedido from '../pages/NovoPedido';
import HistoricoVendas from '../pages/HistoricoVendas';
import Empresa from '../pages/Empresa';
import { useAuth } from '../hooks/useAuth';

// Rota desconhecida: quem está logado vai ao Dashboard; os demais, ao login. (Quem já está logado e abre
// "/login" também vai ao Dashboard: isso é feito pela própria tela de login.)
function RedirecionarInicio() {
  const { autenticado } = useAuth();
  return <Navigate to={autenticado ? '/dashboard' : '/login'} replace />;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* A landing page é a página inicial do site: pública, para quem está logado ou não. */}
        <Route path="/" element={<Apresentacao />} />
        <Route path="/apresentacao" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/recuperar-senha" element={<RecuperarSenha />} />

        {/* Tudo dentro de RotaProtegida exige login; sem ele, volta para /login.
            O MainLayout é uma rota de layout sem path, para não ocupar o "/". */}
        <Route element={<RotaProtegida />}>
          <Route element={<MainLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="funil" element={<Funil />} />
            <Route path="catalogo" element={<Catalogo />} />
            <Route path="estoque" element={<Estoque />} />
            <Route path="novo-pedido" element={<NovoPedido />} />
            <Route path="historico-vendas" element={<HistoricoVendas />} />
            <Route path="empresa" element={<Empresa />} />
          </Route>
        </Route>

        <Route path="*" element={<RedirecionarInicio />} />
      </Routes>
    </BrowserRouter>
  );
}
