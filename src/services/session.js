import {
  api,
  clearCsrf,
  getCsrfToken,
  resetSession,
  sessionEvents,
} from './api';

const changes = new EventTarget();
let session = { status: 'checking' };
let check;
let action;
let channel;
let changedDuringLogin = false;

function removeLegacyData() {
  try {
    localStorage.removeItem('devgamers:userData');
  } catch {
    // O navegador pode bloquear o armazenamento. Nunca o usamos para autenticar.
  }
}

function publish(status, userInfo = null, adminLocation = null) {
  session = { status, userInfo, adminLocation };
  changes.dispatchEvent(new Event('change'));
}

function invalidate(status) {
  check = null;
  resetSession();
  publish(status);
}

async function identity() {
  const { data } = await api.get('/sessions/me');
  const { id, name, email, admin } = data ?? {};
  if (
    typeof id !== 'string' ||
    !id ||
    typeof name !== 'string' ||
    !name ||
    typeof email !== 'string' ||
    !email ||
    typeof admin !== 'boolean'
  ) {
    throw new Error('Identidade inválida.');
  }
  return { id, name, email, admin };
}

export function getSession() {
  return session;
}

export function verifySession(
  adminLocation = check?.adminLocation ?? session.adminLocation,
) {
  if (action || session.status === 'logoutFailed') return;
  if (check && check.adminLocation === adminLocation) return;

  const current = { adminLocation };
  check = current;
  if (session.userInfo) {
    session = { ...session, verifying: true };
    changes.dispatchEvent(new Event('change'));
  } else if (session.status !== 'checking') {
    publish('checking');
  }
  identity().then(
    (user) => {
      if (check !== current) return;
      check = null;
      if (session.userInfo && session.userInfo.id !== user.id) resetSession();
      publish('authenticated', user, current.adminLocation);
    },
    (error) => {
      if (check !== current) return;
      invalidate(error.response?.status === 401 ? 'anonymous' : 'error');
    },
  );
}

export async function login({ email, password }) {
  if (action || session.status === 'logoutFailed') return false;
  action = 'login';
  changedDuringLogin = false;
  invalidate('checking');
  let accepted = false;
  try {
    const { status, data } = await api.post('/sessions', { email, password });
    if (status !== 201) throw new Error('Resposta inesperada.');
    accepted = true;
    resetSession();
    channel?.postMessage('changed');
    await getCsrfToken();
    const user = await identity();
    if (changedDuringLogin || user.id !== data?.id)
      throw new Error('Sessão alterada.');
    publish('authenticated', user);
    return true;
  } catch (error) {
    const invalid = error.response?.status === 400 && !accepted;
    invalidate(invalid ? 'anonymous' : 'error');
    if (accepted) {
      throw new Error(
        'Login aceito, mas não foi possível confirmar a sessão.',
        { cause: error },
      );
    }
    throw new Error(
      invalid ? 'Email ou Senha incorretos' : 'Não foi possível entrar.',
      { cause: error },
    );
  } finally {
    action = null;
  }
}

export async function logout() {
  if (action) return;
  action = 'logout';
  // Consulte os cookies atuais, inclusive se o navegador já removeu a sessão.
  invalidate('loggingOut');
  try {
    const { status } = await api.delete('/sessions');
    if (status !== 204) throw new Error('Saída não confirmada.');
    removeLegacyData();
    invalidate('anonymous');
    channel?.postMessage('changed');
  } catch {
    invalidate('logoutFailed');
  } finally {
    action = null;
  }
}

function expired() {
  if (!action && session.status !== 'logoutFailed') invalidate('anonymous');
}

function forbidden() {
  if (session.userInfo) verifySession();
}

function changed() {
  if (action === 'login') changedDuringLogin = true;
  if (action || session.status === 'logoutFailed') return;
  const { adminLocation } = check ?? session;
  invalidate('checking');
  verifySession(adminLocation);
}

function onReturn(event) {
  if (event.type === 'pageshow' && !event.persisted) return;
  if (document.hidden) return;
  if (action || session.status === 'logoutFailed') return;
  clearCsrf();
  verifySession();
}

export function subscribe(listener) {
  removeLegacyData();
  changes.addEventListener('change', listener);
  sessionEvents.addEventListener('expired', expired);
  sessionEvents.addEventListener('forbidden', forbidden);
  document.addEventListener('visibilitychange', onReturn);
  window.addEventListener('pageshow', onReturn);
  if (window.BroadcastChannel) {
    channel = new BroadcastChannel('devgamers:session');
    channel.onmessage = changed;
  }

  return () => {
    changes.removeEventListener('change', listener);
    sessionEvents.removeEventListener('expired', expired);
    sessionEvents.removeEventListener('forbidden', forbidden);
    document.removeEventListener('visibilitychange', onReturn);
    window.removeEventListener('pageshow', onReturn);
    channel?.close();
    channel = null;
  };
}
