# Design — Simples Híbrido

## Identidade (A92)

**Papel pautado de contador contemporâneo.** A decisão é contábil e o
prazo é curto: a tela é a folha do livro-caixa onde o contador risca a
conta — pauta horizontal, fio vertical de margem em laranja, colunas
separadas como as colunas do livro. Roxo uva profundo (`#3a123d`) é a
tinta/capa; laranja queimado (`#c2511f`) é o lápis de marcação do prazo
e do regime híbrido; papel (`#fbf5ea`) é a folha. Nunca paleta
Armadaine (`#0A1628`/`#00D4B8`/`#FFB020`), nunca o holerite bege/azul
do projeto-modelo, nunca gradiente genérico de dashboard.

Layout em três colunas de livro-caixa: **livro-caixa da empresa**
(entradas), **a decisão** (veredito, barras, medidor de virada,
cenários) e **parâmetros + checklist** (fonte/data e o prazo). O
veredito é o foco primário; o contador regressivo do prazo fica no
cabeçalho como carimbo laranja.

## Tokens (versionados em `src/index.css`)

- Cores: `--uva`, `--uva-profundo`, `--uva-suave`, `--laranja`,
  `--laranja-claro`, `--papel`, `--papel-2`, `--pauta`, `--tinta`,
  `--tinta-suave`, `--verde`, `--vermelho`, `--fio`.
- Tipografia: título serifado (Georgia), corpo do sistema, números
  monoespaçados (livro-caixa alinha à direita). Corpo 16px.
- Espaçamento `--esp-1..5`, raio `--raio`, breakpoints 1180px/760px.
- Contraste AA: tinta sobre papel e branco sobre uva/laranja conferidos
  pelo axe (0 violações nos 3 viewports) e na leitura dos screenshots.

## Estados e dados extremos (A95)

Vazio (sem receita, com próxima ação), erro de CSV/JSON com mensagem e
sem alterar o estado, sucesso de importação/exportação, parâmetros
vencidos (banner vermelho), prazo vencido, checklist com progresso,
hover/focus/active com foco visível de 3px, `prefers-reduced-motion`
respeitado, impressão limpa (`@media print`). Valores extremos são
limitados no parse (tetos de centavos/bp) sem quebrar o layout; tabelas
e barras usam largura proporcional com teto.

## QA visual (A94/A96/A97)

Screenshots 1440×900 (desktop), 1024×768 (média) e 900×620 (mínima do
app) gerados e **olhados** no nascimento: zero sobreposição, corte ou
overflow; baselines versionadas em `tests/visual/`, gate executável em
`scripts/elevacao-ui.mjs` (axe + regressão visual + budget + overflow)
com data congelada para a contagem regressiva não quebrar a baseline.
