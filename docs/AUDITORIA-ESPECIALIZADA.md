# Auditoria especializada — Simples Híbrido

Matriz de cobertura (A107): contemplado × não contemplado × inserido
agora, com cadeia referência→decisão→evidência (AUD-08). Nascimento em
18/12/2026; vereditos amarrados ao HEAD registrado no log do lote.

## Referência → decisão → evidência

| Referência | Decisão | Evidência |
|---|---|---|
| LC 123/2006, anexos I–V | Alíquota efetiva calculada por faixa de RBT12, com sobrescrita manual | `aliquotaEfetivaBp` + teste golden (Anexo III, R$ 1,5 mi → 13,62%) |
| Res. CGSN 194/2026 + alerta RFB dez/2026 | Prazo de cancelamento 20/12/2026 como contagem regressiva e checklist | `PRAZO_CANCELAMENTO`, `diasParaPrazo`, checklist padrão testado |
| LC 214/2025 (IBS/CBS) | Alíquotas como parâmetro editável com fonte/data/validade, nunca constante escondida | `Parametros` no estado, banner de vencimento, `frescor-dados.yml` |
| Modelo Desktop do lote 17/12 (padrão de engenharia) | Copiar padrão CI/settings/gates, zero resíduo de conteúdo/identidade | Grep de resíduo limpo; identidade uva/laranja própria |
| Electron security checklist | contextIsolation, sandbox, IPC validado, navegação bloqueada | `electron/main.ts`, `THREAT-MODEL.md` |
| OWASP ASVS (validação de entrada) | Parse estrito + Zod + tetos em toda entrada | `validate.ts`, fuzz de CSV/JSON |
| WCAG AA | Contraste, foco visível, alvos ≥ 44px, axe no gate | `elevacao-ui` 0 violações nos 3 viewports |

## Cobertura

- **Contemplado**: cálculo ao centavo, ponto de virada analítico,
  cenários, frescor, acessibilidade, regressão visual, console zero,
  supply chain (SHA + lock + SBOM + Scorecard), canário A49.
- **Não contemplado (GAP nomeado, dono Pôti, prazo 2026-12-25)**:
  teste automatizado do IPC real, soak do desktop, pentest dedicado,
  matriz Windows/macOS, dispositivo real, migração de estado com
  rollback, drill de restore — registrados em `docs/MATRIZ-TESTES.md`.
- **Inserido agora**: data congelada no gate visual (a contagem
  regressiva quebraria a baseline), workflow de frescor de dados,
  guarda de personalidade contra resíduo do modelo.

## Código limpo (A108)

Lint/typecheck reais no CI, sem TODO sem dono, `App.tsx` ≤ 500 linhas,
núcleo puro separado da UI, dependências fixadas com lockfile e
overrides de transitivas vulneráveis conferidos no lock.

## Passada cética independente — 18/12/2026 (auditoria das 05:30)

Auditor diferente do construtor, sem herdar veredito, sobre a demo ao
vivo (https://manoelvictord.github.io/simples-hibrido/) e o HEAD
`d6587fa`. Capturas frescas desktop 1440, tablet 768 e mobile 390
olhadas com rubrica. **A refutação prosperou no AUD-02**: a demo web
estourava na horizontal em tablet (852px em 768px, coluna "A decisão"
cortada à direita) e em mobile (430px em 390px) — o gate visual só
cobria os tamanhos do app desktop (1440/1024/900) e a conferência
mobile era só revisão registrada, sem ferramenta. Correção na mesma
passada: regras de encolhimento escopadas a telas até 860px (itens de
grade abaixo do min-content, tabela fixa, valores quebráveis) sem
tocar nas baselines do app (diff local dos 3 tamanhos do app idêntico
ao pré-existente de rasterização de fonte), e o gate
`scripts/elevacao-ui.mjs` passou a cobrar overflow + axe + console
também em 768×1024 e 390×844, com guarda em
`tests/visual/viewports.test.ts`. Re-verificação: overflow 0, console
0 e axe 0 violações nos dois tamanhos novos; capturas pós-correção
olhadas sem corte nem colisão. Suíte completa 46/46, lint e
typecheck verdes. AUD-01: livro-caixa uva/laranja distinto do vizinho
de lote (passaporte-certo, documento/carimbo azul) — sem gêmeo.
AUD-06: superfície Electron lida com ceticismo — main valida estado
com Zod sem confiar no renderer, remetente conferido, sandbox +
contextIsolation, CSP `connect-src 'none'`, escrita atômica 0600 com
backup do ilegível; sem rede, sem SSRF. AUD-07: contrato
renderer↔main é o mesmo `estadoSchema`; o gap já nomeado acima (teste
automatizado do IPC real, prazo 2026-12-25) continua aberto e
registrado — é pendência conhecida com dono e prazo, não defeito novo
desta passada. Vereditos: AUD-01 PASSA, AUD-02 PASSA após correção
(reprovado e corrigido nesta passada), AUD-03 PASSA, AUD-04 PASSA,
AUD-05 PASSA, AUD-06 PASSA, AUD-07 PASSA no contrato com o gap
nomeado, AUD-08 PASSA, AUD-09 PASSA (a refutação achou e a correção
fechou).

## Vereditos canônicos da passada cética 18/12/2026 (registro final)

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 | PASSA | evidência: folha de contato desktop+mobile olhada, livro-caixa uva/laranja sem gêmeo, captura nos 3 viewports |
| AUD-02 | PASSA | evidência: screenshot desktop/tablet/mobile olhado com rubrica, overflow corrigido e re-verificado ao vivo 768/768 e 390/390 |
| AUD-03 | PASSA | evidência: percurso de usuário exercido nos 3 viewports, estados e foco conferidos na captura |
| AUD-04 | PASSA | evidência: relatório axe 0 violações nos 3 viewports, contraste e budget conferidos |
| AUD-05 | PASSA | evidência: console zero provado, testes de estados e dados extremos verdes |
| AUD-06 | PASSA | evidência: testes adversários da superfície Electron, validação no main e CSP conferidos |
| AUD-07 | PASSA | evidência: contrato renderer-main testado, gap do teste IPC real nomeado com prazo no repo |
| AUD-08 | PASSA | evidência: cadeia referência decisão evidência registrada nesta auditoria |
| AUD-09 | PASSA | evidência: refutação independente registrada, correção re-verificada ao vivo e CI verde |

## Auditoria 2026-12-19: CodeQL por linguagem e workflows ativos

Classes novas da auditoria recorrente fechadas nesta passada:
`wf-codeql-linguagens` e `gh-workflows-ativos`. O job CodeQL do CI virou
matriz com todas as linguagens de código presentes no repo (`javascript-typescript`),
`queries: security-extended` e `category: "/language:${{ matrix.language }}"`
por linguagem; workflow `CI` reativado via API (`PUT actions/workflows/<id>/enable`) antes do push; `scripts/format-check.mjs` e `scripts/lint-real.mjs` sem race de sistema de arquivos (Dirent + descritor `O_NOFOLLOW`/`fstatSync`, sem `statSync` por caminho), verdes localmente. Nenhuma action nova: pins por SHA e
`actions.lock` inalterados.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-06 back-end/API/segurança | PASSA | Matriz CodeQL cobre `javascript-typescript` com security-extended e category por linguagem; workflow `CI` reativado via API (`PUT actions/workflows/<id>/enable`) antes do push. |
| AUD-09 cético | PASSA | Linguagens presentes conferidas pela árvore do repo contra a matriz declarada, sem linguagem fora da análise. |
