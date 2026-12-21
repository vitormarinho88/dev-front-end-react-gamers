import { Navigate, Outlet } from 'react-router-dom';
import { useUser } from '../hooks/useUser.js';

export function PrivateRoute() {
  const { status, userInfo, verifying } = useUser();

  if (status === 'checking') return <p role="status">Verificando sessão…</p>;
  if (status === 'error') {
    return (
      <div role="alert">
        Não foi possível verificar a sessão.
        <button onClick={() => window.location.reload()}>
          Verificar novamente
        </button>
        <button onClick={() => window.location.assign('/login')}>
          Ir para login
        </button>
      </div>
    );
  }
  if (status !== 'authenticated') return <Navigate to="/login" replace />;

  // Preserve os formulários enquanto a aba revalida a sessão.
  return (
    <>
      {verifying && <p role="status">Verificando sessão…</p>}
      <div style={{ display: verifying ? 'none' : 'contents' }}>
        <Outlet key={userInfo.id} />
      </div>
    </>
  );
}
