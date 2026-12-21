import axios from 'axios';

function apiOrigin(value) {
  if (!value || !URL.canParse(value)) return null;
  const { origin, protocol } = new URL(value);
  if (origin !== value.replace(/\/$/, '')) return null;
  if (protocol === 'https:' || (import.meta.env.DEV && protocol === 'http:')) {
    return origin;
  }
  return null;
}

const baseURL = apiOrigin(import.meta.env.VITE_API_BASE_URL);
export const apiEnabled = Boolean(baseURL) && import.meta.env.DEV;

export const api = axios.create({
  baseURL,
  withCredentials: true,
  withXSRFToken: false,
  adapter: 'fetch',
});

export const sessionEvents = new EventTarget();
let sessionVersion = 0;
let csrfRequest;

export function clearCsrf() {
  csrfRequest = undefined;
}

export function resetSession() {
  sessionVersion++;
  clearCsrf();
}

// A própria promessa resolvida é o cache. Uma resposta antiga nunca o repõe.
export function getCsrfToken() {
  if (!csrfRequest) {
    const request = api.get('/sessions/csrf').then(({ data }) => {
      if (
        request !== csrfRequest ||
        typeof data?.csrfToken !== 'string' ||
        !data.csrfToken.trim()
      ) {
        throw new Error('Contexto CSRF indisponível.');
      }
      return data.csrfToken;
    });
    csrfRequest = request;
    request.catch(() => {
      if (csrfRequest === request) clearCsrf();
    });
  }
  return csrfRequest;
}

const writes = new Set(['post', 'put', 'patch', 'delete']);

api.interceptors.request.use(async (config) => {
  // Somente caminhos locais. Não aceite troca de origem nem redirecionamentos.
  if (
    !apiEnabled ||
    config.baseURL !== baseURL ||
    typeof config.url !== 'string' ||
    !/^\/?[\w-]/.test(config.url) ||
    /[:\\\s]/.test(config.url) ||
    config.auth
  ) {
    throw new Error('Destino da API não autorizado.');
  }

  if (config.url.startsWith('/sessions') || config.url === '/users')
    config.timeout = 15000;
  config.fetchOptions = { ...config.fetchOptions, redirect: 'error' };
  config.sessionVersion = sessionVersion;
  config.headers.delete('Authorization');
  config.headers.delete('X-CSRF-Token');
  if (writes.has(config.method)) {
    const request = getCsrfToken();
    const token = await request;
    if (request !== csrfRequest) throw new Error('Contexto CSRF alterado.');
    config.headers.set('X-CSRF-Token', token);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.config.sessionVersion !== sessionVersion) {
      throw new Error('Sessão alterada.');
    }
    return response;
  },
  (error) => {
    const { config, status } = error.response ?? {};
    if (config && config.sessionVersion === sessionVersion) {
      if (status === 401 || status === 403) {
        clearCsrf();
        // O próprio fluxo de sessão trata /me, login, cadastro e logout.
        if (!['/sessions/me', '/sessions', '/users'].includes(config.url)) {
          sessionEvents.dispatchEvent(
            new Event(status === 401 ? 'expired' : 'forbidden'),
          );
        }
      }
    }
    return Promise.reject(error);
  },
);
