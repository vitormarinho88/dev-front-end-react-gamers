import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { createServer } from 'vite';

// Carrega os módulos com a transformação de import.meta.env usada pelo Vite.
// O adaptador é substituído antes de cada teste. Não há chamadas à rede.
const vite = await createServer({
  configFile: false,
  envDir: false,
  define: {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(
      'http://localhost:3001',
    ),
  },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());

const { api, resetSession, clearCsrf } = await vite.ssrLoadModule(
  '/src/services/api.js',
);
const { login, logout, getSession } = await vite.ssrLoadModule(
  '/src/services/session.js',
);

const user = {
  id: '1',
  name: 'Teste',
  email: 'teste@example.test',
  admin: false,
};
let calls;
let respond;

beforeEach(() => {
  resetSession();
  calls = [];
  respond = () => ({ data: { csrfToken: 'exemplo' } });
  api.defaults.adapter = async (config) => {
    calls.push(config);
    return { config, status: 200, ...(await respond(config)) };
  };
});

test('compartilha CSRF nas escritas e preserva outros cabeçalhos', async () => {
  await Promise.all(
    ['post', 'put', 'patch', 'delete'].map((method) =>
      api.request({ method, url: '/products', headers: { 'X-Test': 'ok' } }),
    ),
  );
  assert.equal(calls.length, 5);
  assert.equal(calls[0].url, '/sessions/csrf');
  for (const config of calls) {
    assert.equal(config.withCredentials, true);
    assert.equal(config.headers.has('Authorization'), false);
    if (config.method === 'get') {
      assert.equal(config.headers.has('X-CSRF-Token'), false);
    } else {
      assert.equal(config.headers.get('X-CSRF-Token'), 'exemplo');
      assert.equal(config.headers.get('X-Test'), 'ok');
    }
  }
});

test('leituras dispensam CSRF e destinos externos são bloqueados', async () => {
  for (const method of ['get', 'head', 'options']) {
    await api.request({ method, url: '/products' });
  }
  await assert.rejects(api.post('https://api.stripe.com/'));
  await assert.rejects(api.get('//example.test'));
  await assert.rejects(
    api.get('/products', { baseURL: 'https://example.test' }),
  );
  assert.equal(calls.length, 3);
  for (const { headers } of calls)
    assert.equal(headers.has('X-CSRF-Token'), false);
});

test('falha e resposta CSRF atrasada impedem a escrita', async () => {
  respond = () => ({ data: {} });
  await assert.rejects(api.post('/order'));
  const started = Promise.withResolvers();
  const delayed = Promise.withResolvers();
  respond = () => {
    started.resolve();
    return delayed.promise;
  };
  const write = api.post('/order');
  await started.promise;
  clearCsrf();
  delayed.resolve({ data: { csrfToken: 'antigo' } });
  await assert.rejects(write);
  assert.deepEqual(
    calls.map((c) => c.url),
    ['/sessions/csrf', '/sessions/csrf'],
  );
});

test('403 descarta o contexto sem repetir pedidos e pagamentos', async () => {
  respond = (config) => {
    if (config.method === 'get') return { data: { csrfToken: 'exemplo' } };
    throw Object.assign(new Error(), { response: { config, status: 403 } });
  };
  await assert.rejects(api.post('/order'));
  await assert.rejects(api.post('/create-payment-intent'));
  assert.deepEqual(
    calls.map((c) => c.url),
    ['/sessions/csrf', '/order', '/sessions/csrf', '/create-payment-intent'],
  );
});

test('login único troca CSRF e usa somente a identidade de /me', async () => {
  respond = ({ url }) => {
    if (url === '/sessions/csrf')
      return { data: { csrfToken: 'teste-' + calls.length } };
    if (url === '/sessions')
      return { status: 201, data: { ...user, admin: true } };
    return { data: { ...user, extra: true } };
  };
  const credentials = { email: user.email, password: 'ficticia' };
  const first = login(credentials);
  assert.equal(await login(credentials), false);
  assert.equal(await first, true);
  assert.deepEqual(getSession().userInfo, user);
  await api.put('order/1');
  assert.deepEqual(
    calls.map((c) => c.url),
    [
      '/sessions/csrf',
      '/sessions',
      '/sessions/csrf',
      '/sessions/me',
      'order/1',
    ],
  );
  assert.notEqual(
    calls[1].headers.get('X-CSRF-Token'),
    calls[4].headers.get('X-CSRF-Token'),
  );
});

test('login parcial e logout sem 204 mantêm a interface bloqueada', async () => {
  respond = ({ url }) =>
    url === '/sessions'
      ? { status: 201, data: user }
      : { data: { csrfToken: 'exemplo' } };
  await assert.rejects(
    login({ email: user.email, password: 'ficticia' }),
    /Login aceito/,
  );
  assert.equal(getSession().status, 'error');
  await logout();
  assert.equal(getSession().status, 'logoutFailed');
  respond = ({ method }) =>
    method === 'delete' ? { status: 204 } : { data: { csrfToken: 'novo' } };
  await logout();
  assert.equal(getSession().status, 'anonymous');
});
