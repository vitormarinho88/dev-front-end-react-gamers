---
name: refactor-house-style
description: Refatore arquivos JavaScript e React indicados pelo usuário para seguir as convenções do projeto, preservando o comportamento existente.
metadata:
  short-description: Refatorar conforme o House Style
---

# Refatorar conforme o House Style

Refatore somente os arquivos que o usuário indicar. O resultado deve se alinhar às convenções reais do repositório sem alterar o comportamento observável da aplicação.

## Orientação

- Leia as instruções aplicáveis (`AGENTS.md` e instruções em diretórios superiores ou próximos) e os arquivos de configuração relevantes antes de editar.
- Use `.prettierrc.json`, ESLint e exemplos próximos como fontes do estilo. Neste projeto, isso inclui indentação de dois espaços, aspas simples, ponto e vírgula, vírgula final, largura de 80 colunas e as regras de React Hooks e Vite Refresh.
- Siga a organização já usada no código: componentes reutilizáveis em `src/components/`, telas em `src/containers/`, estado compartilhado em `src/hooks/`, rotas em `src/routes/`, layouts em `src/layouts/` e serviços/utilitários em seus diretórios existentes. Não mova arquivos sem necessidade para a tarefa.
- Preserve convenções locais de nomes, organização de imports, composição de componentes, estilos, estado, chamadas à API e tratamento de erros. Consulte arquivos vizinhos quando a configuração não definir uma escolha.

## Limites da refatoração

- Mantenha contratos públicos e comportamento: props, exports, rotas, formato de dados, efeitos, chamadas de API, estados de carregamento/erro, mensagens e fluxos de checkout ou pagamento.
- Reorganize ou remova imports somente quando isso for seguro; preserve imports com efeitos colaterais e a ordem quando ela for relevante.
- Não introduza bibliotecas, padrões arquiteturais, abstrações ou mudanças funcionais que não sejam necessárias para alinhar os arquivos solicitados.
- Não altere arquivos fora do escopo indicado, exceto quando uma instrução do projeto exigir uma mudança diretamente necessária; explique essa necessidade.
- Se uma inconsistência revelar que o estilo local conflita com a preservação do comportamento ou se houver ambiguidade que impeça uma refatoração segura, mantenha a semântica existente e esclareça a limitação ao usuário.

## Validação e entrega

- Após editar, revise o diff para confirmar que as mudanças estão limitadas aos arquivos autorizados e que não alteram a lógica observável.
- Siga os comandos de validação documentados pelo projeto. Neste repositório, `yarn lint` e `yarn build` são as verificações recomendadas antes de entregar mudanças; informe claramente se não puder executá-las.
- Não invente testes ou infraestrutura de testes. Execute verificações adicionais apenas quando forem solicitadas ou previstas pelas instruções aplicáveis.
- Na resposta, resuma os arquivos refatorados, os principais ajustes de estilo e as verificações executadas, incluindo falhas ou limitações.
