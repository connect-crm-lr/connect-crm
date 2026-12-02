import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function MainLayout() {
  return (
    // Fundo transparente: o linho com a trama sutil vem do body (index.css).
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />

      {/* Área principal: minWidth 0 deixa o conteúdo encolher e as tabelas rolarem por dentro. */}
      <main style={{ flex: 1, minWidth: 0, padding: '30px clamp(18px, 3vw, 40px) 56px', overflowY: 'auto' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
