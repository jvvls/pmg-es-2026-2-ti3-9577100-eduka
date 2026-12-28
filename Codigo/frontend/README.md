# Frontend — Eduka

SPA em React 19 + TypeScript, com build pelo Vite, rotas pelo React Router 7 e lint pelo Oxlint.
Não usa biblioteca de UI: os componentes são próprios e estilizados com CSS Modules.

## Comandos

A partir de `Codigo/frontend/` (Node 20+):

```bash
npm install
npm run dev      # servidor de desenvolvimento em http://localhost:5173
npm run build    # checagem de tipos (tsc -b) + build de produção em dist/
npm run lint     # oxlint
npm test         # testes de tela (Vitest); npm run test:watch reexecuta ao salvar
npm run preview  # serve o build localmente
```

Os testes de tela ficam ao lado do componente (`Componente.test.tsx`) e rodam no jsdom, sem
navegador nem backend. `simularApi` (em `src/test/api.ts`) troca só o `fetch`: a tela passa pelo
`apiRequest` de verdade, inclusive o `ProblemDetail` com `codigo` que vira `ApiError`. Tela que pergunta
antes de sair, ou com formulário em diálogo, monta com `renderNaRota` (em `src/test/rota.tsx`): o
`useBlocker` não funciona dentro de `<MemoryRouter>`. Para as
telas que consultam o backend em intervalos (a espera do PIX), use os timers falsos do Vitest
(`vi.useFakeTimers({ shouldAdvanceTime: true })`) e avance o relógio, como em
`ModalPagamentoFatura.test.tsx`.

No Docker de desenvolvimento, o código é copiado para a imagem no build. Depois de alterar o
frontend, reconstrua o container: `docker compose -f Codigo/docker-compose.yml up -d --build frontend`.

## Estrutura

```text
src/
├── main.tsx, App.tsx     Entrada da aplicação
├── routes/               router.tsx (rotas), paths.ts (caminhos) e RotaProtegida.tsx
├── roles/                Um módulo por perfil de usuário, cada um com routes.tsx, layouts/,
│   │                     pages/ e, quando precisa, components/ e hooks/ próprios
│   ├── super_admin/      LoginAdmin, painel de escolas (PainelEscolas), EditarEscola, Faturas
│   │                     (de uma escola) e Faturas da plataforma (de todas)
│   ├── master/           Início (resumo da escola e do financeiro), Recebimentos e Plano e faturas
│   ├── secretaria/       Início, Alunos, Professores, Acadêmico (períodos, cursos,
│   │                     disciplinas e turmas), Alocação de professores e Matrículas
│   ├── professor/        Início, Minhas turmas, Avaliações, Notas e Chamada
│   ├── aluno/            Boletim (com Provas e tarefas), Pagamentos e Meus dados
│   └── financeiro/       Início (resumo financeiro), Cobranças, Nova cobrança, Despesas e Relatórios;
│                         em /financeiro/alunos, a tela Alunos da secretaria só para consulta
├── pages/                Telas fora dos perfis: Home (página inicial), Login (escola, com
│                         código por e-mail e primeiro acesso), LoginDev, AreaEmConstrucao,
│                         PaginaNaoEncontrada
├── components/           Componentes compartilhados (ver "Componentes" abaixo)
├── hooks/                useCarregamento (busca com cancelamento e recarga), useDetalhe
│                         (detalhe ao abrir um modal), usePaginacao (paginação de lista já
│                         carregada e useListaPaginada, página a página do backend), useTermoAdiado
│                         (busca que espera a digitação parar), usePopoverFlutuante (dropdowns e calendário),
│                         useAlterado e useConfirmarSaida ("Sair sem salvar?"), useSaidaPorSuspensao
├── services/             api.ts, authService.ts e um service por recurso da API (escola,
│                         aluno, professor, acadêmico, alocação, matrícula, dashboard, portais)
├── types/                Tipos que espelham os DTOs do backend
├── utils/formatters.ts   Máscaras, validação e formatadores (CPF/CNPJ, CEP, telefone, pontos, plural, data de hoje)
├── styles/global.css     Tokens de cor, fontes, raios, sombras e animações
└── assets/               Logos (cópias de Artefatos/identidade-visual/)
```

Código usado por mais de um perfil fica em `components/`, `hooks/`, `services/`, `types/` ou
`utils/`, nunca dentro da pasta de outro perfil.

## Rotas e autenticação

* `/` é a página inicial pública (`Home`). O login da escola (master, secretaria, financeiro,
  professor e aluno) fica em `/login`; o do `SUPER_ADMIN`, em `/login/admin`.
* O login da escola segue a verificação em duas etapas do backend: com a senha certa, a tela pede
  o código de 6 dígitos enviado por e-mail (`VerificacaoCodigo`); com senha provisória, pede a
  troca de senha do primeiro acesso. Depois o usuário vai para a área do próprio perfil
  (`rotaInicialPorPerfil` em `routes/paths.ts`).
* Cada perfil tem uma rota-mãe (`/super-admin`, `/master`, `/secretaria`, `/financeiro`,
  `/professor`, `/aluno`) guardada por `RotaProtegida`. Sem sessão, ela manda para o login; com
  sessão de outro perfil, manda para a área do próprio usuário. É só conveniência de navegação:
  quem garante o acesso é o backend, que responde `403`.
* `/login/dev` (só em dev): um botão por perfil que entra com as contas de teste do `DevDataSeeder` e abre a área do perfil. A rota só é registrada quando `import.meta.env.DEV` é verdadeiro, então não existe no build de produção. Com a verificação em duas etapas ligada, o login de um clique não funciona: use `LOGIN_VERIFICACAO_HABILITADA=false` no `.env`.
* Use sempre as constantes de `paths` em vez de strings de rota soltas.

## Componentes

Toda tela logada segue o mesmo esqueleto. Antes de criar um componente, veja se um destes já
resolve:

| Componente | Para quê |
|---|---|
| `PainelLayout` | Casca de toda tela logada: barra lateral com a marca, o menu, "Ajuda" e "Sair" (gaveta abaixo de 1080px), e o topo da página com título, subtítulo, voltar e ações. Cada perfil tem um `*Layout` em `roles/<perfil>/layouts/` que só define o contexto e os itens do menu, com `grupo` opcional. |
| `StatCards` + `StatCard` | Faixa única de números no topo de listagens e dashboards (`alerta` em vermelho, `atencao` em âmbar). |
| `Tabela` + `Moldura` | Tabela padrão, com as classes de célula (`principal`, `numero`, `acoes`...). No celular cada linha vira um bloco, com o rótulo de `data-rotulo`. |
| `Rolagem` | Área com rolagem que mostra uma sombra leve no lado que esconde conteúdo. Já vem na `Tabela`; use direto em lista com altura limitada. |
| `Lista` + `ItemLista` | Linhas de título, detalhe, valor e ação, quando não há colunas a comparar. |
| `BarraFiltros`, `CampoBusca`, `Opcoes` | Busca e filtros acima de uma tabela ou lista. |
| `Abas` | Troca de painel dentro da mesma tela. |
| `Estado`, `Aviso` | Carregando, erro e vazio; e mensagens de sucesso, erro, atenção ou informação. |
| `Dados`, `Formulario`, `LinkVoltar` | Rótulo e valor em detalhes; seções e ações de formulário de página; link de volta. |
| `TelaAcesso` | Casca das telas sem login: entrar, recuperar senha, aviso de privacidade, página não encontrada. |
| `SecaoTurmas` | Turmas com suas disciplinas, no perfil do professor e nos dados do aluno. |
| `Dashboard` | Peças das telas de Início: `Painel`, `Colunas`, `Medidor` (em texto), `Linhas`, `Atalhos`, `TabelaComparativa` (séries por período, com total), `PainelVazio` e `EstadoDashboard`. |
| `PainelFinanceiro` | Blocos do resumo financeiro (`GET /dashboard/financeiro`), comuns ao Início do financeiro e ao do `MASTER`: `EntrouESaiu`, `VencemNaSemana`, `UltimosPagamentos` e `UltimasAcoes`. |
| `Modal` | Casca de todo diálogo: título, botão de fechar, corpo com rolagem e rodapé (`tamanho` pequeno, médio ou grande; `ocupado` impede fechar enquanto salva). Com `onEnviar`, vira formulário. Com `alterado` (de `useAlterado`), fechar pergunta "Sair sem salvar?"; nesse caso o `rodape` é uma função que recebe o `fechar` do diálogo. Ao fechar, devolve o foco a quem abriu. |
| `ModalCadastro` | Formulário curto em duas colunas, com Cancelar/Salvar, tratamento do erro de envio e "Sair sem salvar?" quando os `valores` mudaram. |
| `ModalDetalhes` | Detalhe somente leitura, em seções de rótulo/valor. |
| `ConfirmarExclusao` | Pergunta antes de excluir; aceita texto próprio e uma ação alternativa (ex.: "Inativar em vez disso"). |
| `Button` | Variantes `primary`/`accent` (roxo), `outline` (borda), `danger` (excluir confirmado) e `dangerOutline` (excluir na linha da tabela). Sem texto, fica compacto. |
| `Campo`, `Select`, `CampoData`, `Switch` | Campos de formulário com rótulo, dica e erro. Use `Select` e `CampoData` em vez dos controles nativos do navegador. |
| `Badge`, `Icon` | Situação (ativo, suspenso...) e ícones SVG. |
| `Paginacao` | Rodapé de toda lista paginada: "1–10 de 42", itens por página (10, 20 ou 50), números das páginas, Anterior e Próxima. Some quando tudo cabe numa página. Recebe o estado de `usePaginacao` ou de `useListaPaginada` (ver abaixo). |
| `TabelaFaturas` | Faturas da plataforma, da mais recente para a mais antiga, com a paginação embaixo. |

## Listas paginadas

Lista que cresce (alunos, professores, cobranças, despesas, faturas) vem do backend uma página por
vez, pelo `GET .../pagina` do recurso. Use `useListaPaginada` com uma função de busca memorizada
com `useCallback` sobre a busca e os filtros: trocar a função é trocar de lista, e ela volta para
a primeira página. O hook já cancela a consulta anterior, mantém a página atual na tela enquanto a
próxima chega (`atualizando`, que também trava os botões da `Paginacao`), volta para a última
página se a lista encolheu e lê a mesma página de novo com `recarregar` (depois de cadastrar ou
editar). Enquanto não há o que buscar (ex.: nenhuma turma escolhida, como na Chamada), passe `null`
no lugar da função. Para a busca por texto, passe o termo por `useTermoAdiado`, que só o entrega quando a
digitação para. Cards e contadores das abas vêm no `resumo` da própria página, contados no
backend sobre a escola inteira.

Lista pequena que a tela precisa inteira (as matrículas de uma turma, as faturas de uma escola no
Plano e faturas) é carregada uma vez e paginada no front com `usePaginacao`, passando
`reiniciarCom` com a busca e o filtro para voltar à primeira página quando eles mudam.

Busca feita no frontend usa `correspondeBusca` (`utils/formatters.ts`), que ignora acento e maiúscula.

Não use `window.alert` nem `window.confirm`: avisos e confirmações são diálogos com `Modal`. Tela com
algo digitado e não salvo usa `useConfirmarSaida` com `ConfirmarSaida`; em diálogo, basta o `alterado`.

## Comunicação com a API

Nenhuma tela chama `fetch` diretamente. Tudo passa por `apiRequest` (`services/api.ts`), que:

* usa como base `VITE_API_URL` ou, se ausente, `http://localhost:8080` em dev e `/api` em prod;
* injeta `Authorization: Bearer <token>`, lido do `localStorage` (chave `eduka.accessToken`);
* transforma respostas de erro e falha de conexão em `ApiError` (com o `status` HTTP e uma
  mensagem pronta para exibir).

## Estilo

* **Tokens em `styles/global.css`.** Cores, raios e sombras são variáveis CSS (`--color-primary`,
  `--color-primary-text`, `--color-border`, `--shadow-lg`...). Não use cores fixas nos módulos.
* **Plano:** a página se organiza com título de seção, linha divisória e moldura (borda de 1px, para
  tabela, lista, faixa de números e formulário). Sem moldura dentro de moldura, gradiente ou vidro.
  Sombra (`--shadow-lg`) só no que abre por cima: modal, menu, calendário, dica e gaveta.
  A única outra é o sinal de rolagem da `Rolagem`.
* **Sem gráficos nem ilustrações:** o dado aparece em tabela, lista ou número. Ícone só no menu e em
  ações.
* **Roxo é ação ou seleção:** botão principal (um por tela), link, item ativo e foco.
* **Pontos de quebra:** 1180px (duas colunas viram uma), 1079px (a barra lateral vira gaveta) e 640px
  (a tabela vira blocos).
* **Fonte:** Figtree, nos pesos 400 a 700 (`--font-sans`), do Google Fonts em `index.html`.
* **Tema:** apenas claro. Não há modo escuro.
* **Animação:** só `--animacao-aparecer`, em variável porque o CSS Modules renomeia `@keyframes` por
  arquivo. É desligada quando o sistema pede movimento reduzido (`prefers-reduced-motion`).
* **Âmbar** (`--color-warning`) para pendência que não é erro; vermelho (`--color-danger`) para erro
  e ação destrutiva.
