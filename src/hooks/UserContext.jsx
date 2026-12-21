import { createContext, useEffect, useSyncExternalStore } from 'react';
import { useLocation, useMatch } from 'react-router-dom';
import { apiEnabled } from '../services/api';
import {
  getSession,
  login,
  logout,
  subscribe,
  verifySession,
} from '../services/session';

// eslint-disable-next-line react-refresh/only-export-components
export const UserContext = createContext(null);

export function UserProvider({ children }) {
  const session = useSyncExternalStore(subscribe, getSession);
  const location = useLocation();
  const admin = Boolean(useMatch('/admin/*'));

  useEffect(() => {
    if (apiEnabled && (admin || getSession().status === 'checking')) {
      verifySession(admin ? location : null);
    }
  }, [admin, location]);

  if (!apiEnabled) {
    return (
      <p role="alert">
        Autenticação indisponível. Verifique o ambiente e VITE_API_BASE_URL.
      </p>
    );
  }

  if (session.status === 'loggingOut') return <p role="status">Saindo…</p>;
  if (session.status === 'logoutFailed') {
    return (
      <div role="alert">
        Não foi possível confirmar a saída. A sessão pode continuar ativa.
        <button onClick={logout}>Tentar sair novamente</button>
      </div>
    );
  }

  return (
    <UserContext.Provider value={{ ...session, login, logout }}>
      {children}
    </UserContext.Provider>
  );
}
