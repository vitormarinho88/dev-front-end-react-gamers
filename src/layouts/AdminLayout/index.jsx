import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { SideNavAdmin } from '../../components/SideNavAdmin';
import { useUser } from '../../hooks/useUser.js';
import { Container } from './styles.js';

export function AdminLayout() {
  const { adminLocation, userInfo } = useUser();
  const location = useLocation();

  if (adminLocation !== location) {
    return <p role="status">Verificando permissão…</p>;
  }
  if (userInfo?.admin !== true) return <Navigate to="/home" replace />;

  return (
    <Container>
      <SideNavAdmin />
      <main>
        <section>
          <Outlet />
        </section>
      </main>
    </Container>
  );
}
