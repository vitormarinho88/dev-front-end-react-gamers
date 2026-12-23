# FE-03 — Integração de sessão por cookies e CSRF

## Escopo e diagnóstico

A instância em `src/services/api.js` recuperava um JWT de
`devgamers:userData` a cada chamada e construía o cabeçalho Bearer.
`Login` entregava todo o JSON a `UserContext`, que o persistia.
`PrivateRoute` e `AdminLayout` verificavam a existência de `token`.
FE-01 bloqueava inclusive administradores porque faltava uma consulta
autoritativa de permissão. O Header só limpava o estado local e o link
de saída administrativo usava `onclick` em vez de `onClick`.

A inspeção dos guias FE-02.1 e FE-02.2, das rotas, dos controllers e dos
middlewares confirmou o contrato de cookies. Login inválido retorna 400,
enquanto a interface esperava 401 ou 409. O cadastro duplicado também
retorna 400 com `message`, e erros de validação usam `error`. A API
ainda seleciona Bearer por padrão e só registra a rota CSRF no modo cookie.
A integração requer a configuração explícita abaixo.

## Execução local

1. No `dev-backend-api`, use os serviços PostgreSQL e MongoDB de
   desenvolvimento, o esquema do projeto e uma chave Stripe de teste.
   Configure as variáveis exclusivamente no ambiente do servidor e inicie
   com `pnpm dev`. A porta do servidor é 3001.
2. No Front-End, use Node.js 24 e Yarn 1.22.22. Execute
   `yarn install --frozen-lockfile`. Defina em `.env.local` somente a
   origem pública indicada em `.env.example`. Preserve os valores já existentes.
3. Execute `yarn dev --strictPort`. A origem verificada no Vite foi
   `http://localhost:5173`. Use o mesmo hostname na API e na loja.
   Misturar localhost e 127.0.0.1 interfere em CORS e SameSite.

| Ambiente | Variável | Valor ou requisito |
| --- | --- | --- |
| Vite | `VITE_API_BASE_URL` | `http://localhost:3001` em desenvolvimento |
| API | `NODE_ENV` | `development` para integração local |
| API | `AUTH_MODE` | `cookie` |
| API | `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` sem caminho, barra final ou curinga |
| API | `JWT_SECRET` | Segredo aleatório com pelo menos 32 bytes |
| API | `CSRF_SECRET` | Outros 32 bytes aleatórios em base64url canônico sem preenchimento, 43 caracteres |

Nunca coloque segredos em variáveis Vite. A origem da API deve ser HTTP(S)
canônica, sem credenciais, caminho, consulta ou fragmento. A barra final é
opcional. Configuração ausente ou inválida bloqueia o cliente. HTTP é
restrito a desenvolvimento. O build de produção mantém a autenticação
desativada mesmo com HTTPS e mostra um aviso de indisponibilidade.
Não há fallback para localhost ou Bearer.

A API deve autorizar credenciais para a origem exata, responder ao
preflight OPTIONS e permitir Content-Type e X-CSRF-Token, além dos
métodos usados. Em modo cookie, a emissão CSRF e as escritas exigem
Origin autorizado ou, se ausente, Referer válido da origem permitida.

## Contrato e estado

| Requisição | Dados e resposta |
| --- | --- |
| GET /sessions/csrf | 200 com `{ csrfToken }` para os cookies atuais |
| POST /users | Envia `name`, `email`, `password`. 201 com identidade pública. Segue para login |
| POST /sessions | Envia `email`, `password`. 201 com identidade pública e os cookies do servidor |
| GET /sessions/me | 200 com `{ id, name, email, admin }` consultado no banco. 401 sem identidade válida |
| DELETE /sessions | 204 sem corpo. A API expira ambos os cookies, inclusive no logout sem JWT válido |

Os cookies `devgamers_session` e `devgamers_csrf` são HttpOnly, host-only,
Path=/, SameSite=Lax e têm duração de sete dias na emissão. O navegador
cuida deles. A emissão CSRF pode reutilizar o cookie válido e não estende o
JWT. A API envia no-store nas respostas de sessão.

- **Transporte.** Somente a instância da loja usa `withCredentials: true`.
  O adaptador fetch recusa redirecionamentos. O interceptor bloqueia URLs
  externas e substituição da base, remove Authorization e deixa o navegador
  montar o boundary do FormData. POST, PUT, PATCH e DELETE aguardam
  X-CSRF-Token. GET, HEAD e OPTIONS dispensam esse cabeçalho.
- **CSRF.** A promessa de GET /sessions/csrf fica em memória por aba e
  serve às chamadas concorrentes. Falhas impedem a escrita. Descartar a
  referência invalida também respostas pendentes. A versão da sessão
  impede que respostas anteriores sobrescrevam o contexto seguinte.
- **Inicialização.** `UserContext` observa `services/session.js` por
  `useSyncExternalStore`. A assinatura remove somente
  `devgamers:userData`. A chave `devgamers:CartInfo` permanece intacta.
  A verificação inicial e a recarga usam /me. Consultas pendentes da
  mesma navegação são compartilhadas no StrictMode. A identidade aceita
  contém somente os quatro campos públicos, com admin booleano.
- **Login.** As submissões aguardam a verificação inicial. O login obtém
  CSRF, envia as credenciais, invalida o contexto pré-login, obtém o novo
  CSRF e confirma /me e a correspondência de id antes de abrir /home.
  Há exclusão mútua entre login e saída. Após 201 seguido de falha, a tela
  informa a confirmação incompleta e permite verificar a sessão novamente.
- **Cadastro.** A lista explícita de campos exclui admin. O servidor
  determina as permissões. Não há login automático.
- **Saída.** Header e SideNavAdmin bloqueiam a interface, consultam CSRF
  para os cookies atuais e enviam DELETE. Somente 204 confirma a saída e
  leva ao login pela guarda privada. Uma falha deixa a interface protegida
  bloqueada e oferece nova tentativa explícita. O cookie pode continuar
  válido após falha e uma recarga volta a consultar o servidor.
- **Rotas.** Verificação inicial, anonimato e erro impedem acesso.
  A área administrativa exige uma resposta de /me para a navegação
  atual e `admin === true`. Usuário comum segue para /home. A API decide
  cada autorização. As listas cancelam leituras ao desmontar a tela.
- **Abas.** BroadcastChannel anuncia apenas uma mudança. A outra aba
  descarta o contexto e consulta /me. Ao voltar à aba ou restaurar a
  página do cache de navegação, a loja descarta CSRF e revalida a sessão
  ocultando o conteúdo protegido. Sem BroadcastChannel a detecção depende
  desse retorno ou de respostas da API. Não há monitoramento contínuo.

## Erros e escritas

401 autenticado invalida a sessão e o CSRF. O próprio fluxo de /me
trata a ausência de sessão sem redirecionamento recursivo. Falhas de rede,
resposta inválida e 500 em /me bloqueiam a autorização e oferecem nova
consulta. As chamadas de sessão e cadastro têm limite de 15 segundos.

403 pode indicar origem, CSRF ou permissão. Não há código de causa estável
e o navegador pode apresentar a recusa CORS como erro de rede. A loja
descarta o CSRF e revalida a identidade nas operações da sessão ativa.
Um 403 isolado não encerra a sessão. Não há renovação de JWT nem repetição
automática de escritas pela aplicação.

Pedidos, intenções de pagamento, produtos e status de pedidos usam o
mesmo cliente. Não há formulário de escrita de categorias nesta versão.
As rotas POST e PUT de categorias podem ser chamadas pelo mesmo cliente.
O SDK Stripe continua separado. Identificadores, client secret, confirmação
Stripe, itens, quantidades e cálculos existentes foram preservados.
Se o resultado for incerto, confira o estado anterior antes de uma nova
ação. Após pagamento aprovado e erro de pedido, a tela orienta consultar
a loja e mantém o botão de pagamento desativado.

## Validação realizada

- Antes das alterações, `yarn lint` e `yarn build` passaram. Não havia
  script de testes no Front-End. O build já alertava sobre chunk acima
  de 500 kB.
- `yarn test` executa seis testes com node:test e adaptador Axios simulado,
  sem dependências novas. Cobrem métodos, destino, concorrência, falha e
  descarte de CSRF, 403 sem reenvio, login concorrente e parcial e saída
  sem confirmação. Execute também `yarn lint` e `yarn build`.
- `node --test` no Back-End passou nos 75 cenários, com zero falhas.
- Integração local em Chrome headless isolado, com o protocolo DevTools,
  Vite e a aplicação Express do repositório vizinho em development/cookie.
  Foram usados segredos efêmeros, dados fictícios e modelos e uploads em
  memória. Autenticação, autorização, CORS, CSRF e cookies usaram o código
  do servidor. A Stripe e a criação da intenção foram simuladas no fluxo
  de checkout. Nenhuma cobrança foi realizada.

| Cenário executado no navegador | Observação |
| --- | --- |
| Cadastro, login inválido e válido, recarga e segunda aba | Apenas identidade confirmada liberou o acesso. Os dois cookies eram HttpOnly e Lax. Somente o carrinho permaneceu no armazenamento local e sessionStorage ficou vazio |
| Chave legada adulterada e acesso anônimo ou comum | Chave removida, painel bloqueado. Administrador confirmado navegou entre produtos, pedidos e novo produto |
| Login parcial, demora e erro 500 de identidade | Conteúdo protegido bloqueado, sem sucesso prematuro |
| Verificação das chamadas | Sem Authorization. CSRF apenas nas escritas. Uma obtenção para quatro métodos concorrentes. Destino externo rejeitado sem envio. Falha ou resposta CSRF descartada impediu a escrita |
| Multipart via Axios no navegador | POST e PUT de produtos e categorias e PUT de pedido passaram com modelos simulados. O armazenamento em disco não foi acionado |
| 403 administrativo e por falta do cookie CSRF | Revalidação sem repetição da escrita. A retirada de admin no modelo fechou o painel mantendo a sessão comum |
| 401, cookie removido, logout repetido e conexão interrompida | 401 fechou a interface. Logout válido removeu ambos os cookies. Falha exigiu nova tentativa explícita. Login e logout foram observados entre duas abas |
| Carrinho e checkout simulado | Item preservado na recarga. Uma intenção e um pedido no caminho de sucesso até /complete |
| Falha financeira injetada antes do processamento | Com 503 ocorreu um POST por operação. No corte abrupto do socket houve uma chamada fetch por operação, mas o servidor de teste observou até três POSTs de /order. Não há garantia de execução única no transporte |

O Chrome também apontou a marcação preexistente de uma imagem diretamente
em uma linha da tabela do carrinho. A correção visual ficou fora da FE-03.

## Limites e próximas etapas

PostgreSQL e MongoDB não estavam disponíveis nas portas locais configuradas.
Faltam validação com bancos reais, persistência de arquivos, formulários
administrativos completos, Stripe em modo de teste real, expiração natural
e reabertura do navegador após encerramento do processo. O teste de segunda
aba e a remoção do cookie não cobrem o ciclo inteiro de sete dias.

Antes de FE-03.1, validar os consumidores no modo cookie, incluindo esses
cenários, manter a suíte verde e planejar a retirada do Bearer e do JWT no
JSON do Back-End. O logout não revoga cópias do JWT antes do vencimento.
BE-06 a BE-09 ainda devem cobrir segurança financeira, incluindo validação
de valores e pagamentos e idempotência de pedidos e intenções em BE-08 e
BE-09. Não é seguro depender apenas do bloqueio do botão.

Produção permanece bloqueada. Antes de qualquer ativação, definir domínios
reais, exigir HTTPS e Secure, verificar SameSite e cookies entre as origens,
preflight, allowlist CORS, segredos independentes e política de revogação.
A liberação precisa de uma mudança posterior coordenada nos dois projetos.
