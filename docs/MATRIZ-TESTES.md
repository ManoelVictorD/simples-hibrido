# Matriz de testes (A65) — Simples Híbrido

Camadas da matriz canônica com ferramenta real + comando, N/A por
superfície inexistente (nunca por improbabilidade) ou GAP nomeado com
dono e prazo. Superfície: desktop local/offline (Electron + React) com
demo web estática do mesmo código; sem servidor, conta, API ou rede.
Nascimento em 2026-12-18 já com o piso dos 694 + design/QA visual +
gate AUD-01–09 (`docs/AUDITORIA-NASCIMENTO.md`).

| # | Camada | Teste / evidência / N/A / GAP |
|---|---|---|
| 1 | Unidade | Alíquota efetiva por anexo, DAS × híbrido ao centavo, crédito B2B, ponto de virada, cenários, CSV/JSON, frescor, prazo — `src/lib/__tests__/core.test.ts` (`npm test`) |
| 2 | Componente | Exemplo com veredito, importar CSV, erro sem quebrar, vazio, relatório, checklist, JSON inválido/válido, exportação, campos inválidos revertem — `src/components/__tests__/App.test.tsx` |
| 3 | Integração | Núcleo + Zod + importação/exportação juntos; IPC revalida no main; teste automatizado do canal IPC protegido em `src/lib/__tests__/resolucao-23-12.test.ts` (resolução 23/12/2026): remetente próprio executa, estranho, embutido e argumento fora do esquema são recusados |
| 4 | Contrato/API | N/A — sem API nem servidor; contrato interno é o schema Zod testado com entradas hostis |
| 5 | Sistema | Build web + Electron + pacote AppImage/deb com teste de fumaça no CI; demo com uptime e conteúdo conferido |
| 6 | E2E/UI | Chromium headless: exemplo → importar CSV → checklist → relatório, 0 console, 0 rede externa — `scripts/console-check.mjs` no CI |
| 7 | Acessibilidade | axe-core em `scripts/elevacao-ui.mjs` nos 3 viewports, falha em critical/serious; nascimento: 0 violações |
| 8 | Visual/regressão | Screenshot vs baselines versionadas 1440×900, 1024×768, 900×620, diff máx 2%, fonte determinística, data congelada (contagem regressiva); baselines olhadas no nascimento |
| 9 | Performance | Budget em `scripts/elevacao-ui.mjs`: medido 316.411 bytes, budget ratchet 348.000 (+10%), load ≤ 20.000 ms |
| 10 | Carga | N/A — sem servidor próprio; demo estática, cálculo local de usuário único |
| 11 | Estresse | CSV até 500 linhas com erro por linha; JSON até 5 MB; tetos de centavos/bp no parse e no schema |
| 12 | Soak | 2000 simulações repetidas determinísticas sem vazar estado, em `src/lib/__tests__/resolucao-23-12.test.ts` (resolução 23/12/2026) |
| 13 | Spike | N/A — sem servidor para receber pico; hospedagem estática absorve a demo |
| 14 | Segurança SAST | CodeQL security-extended, Semgrep e Trivy bloqueantes; ESLint + tsc estrito |
| 15 | Segurança DAST | ZAP baseline contra a demo publicada, gate em HIGH |
| 16 | Segurança IAST | N/A — sem servidor/runtime instrumentável; app local sem rede |
| 17 | SCA | npm audit, Socket, Dependabot com cooldown 7d/30d major, SBOM CycloneDX, lockfile, overrides de transitivas |
| 18 | Secret scan | Gitleaks histórico completo (`useDefault = true`), TruffleHog verified/unknown, secret scanning + push protection |
| 19 | Fuzz | fast-check: simulação com entradas extremas, CSV/JSON arbitrários nunca lançam — `src/lib/__tests__/fuzz.test.ts` |
| 20 | Pentest | corpus hostil de CSV e JSON em `src/lib/__tests__/resolucao-23-12.test.ts` (resolução 23/12/2026): fórmula, script e poluição de protótipo rejeitados; IPC de origem estranha recusado |
| 21 | Mutação | Stryker em `core.ts` + `validate.ts` + `App.tsx`, workflow semanal + manual (`npm run test:mutation`); break no config, score medido no nascimento registrado no log do lote |
| 22 | Property-based/metamórfico | Mais B2B nunca reduz o crédito extra; receita = B2B+B2C; crédito de entrada ≤ bruto — fast-check |
| 23 | Snapshot | Baselines visuais versionadas + snapshot local sincronizado com o HEAD remoto após o push |
| 24 | Compatibilidade | Node ≥ 24.24.0, Electron 45, Chromium headless; alvos Linux, Windows e macOS declarados no electron-builder e scripts dist:win e dist:mac conferidos em teste (resolução 23/12/2026) |
| 25 | Dispositivo | viewport móvel, breakpoints, foco visível e forced-colors conferidos em teste (resolução 23/12/2026), além dos viewports do gate visual |
| 26 | Responsivo | Breakpoints 1180px/760px, overflow horizontal zero provado nos 3 viewports pelo gate |
| 27 | Offline/PWA | Desktop offline por desenho (CSP `connect-src 'none'`); demo não é PWA instalável — N/A cache/sincronização |
| 28 | Migração/dados | Estado JSON validado por Zod; ilegível vai para quarentena datada antes de sobrescrever; migração e rollback testados em `src/lib/__tests__/resolucao-23-12.test.ts` (resolução 23/12/2026): exportar, importar e reimportar idempotente, versão futura e backup corrompido recusados sem sobrescrever |
| 29 | Cobertura | Vitest v8 com threshold ratchet medido (89/78/86/91, menor medição local×CI) — `npm run test:coverage` reprova abaixo |
| 30 | Console silencioso | `scripts/console-check.mjs`: 0 mensagens, 0 pageerror, 0 rede externa no fluxo completo (A39) |
| 31 | Frescor de dados | Parâmetros com fonte/data/validade + banner de vencimento + workflow agendado `frescor-dados.yml` que reprova validade vencida no exemplo |
| 32 | innerHTML | Zero em `src/`; guarda de teste reprova `innerHTML`/`document.write`/`dangerouslySetInnerHTML` |
| 33 | Monolito de UI | `App.tsx` ≤ 500 linhas; guarda reprova arquivo de UI > 800 linhas |
| 34 | Design/personalidade | Tokens uva/laranja/pauta + pauta de livro-caixa; teste reprova paleta Armadaine e resíduo do modelo |
| 35 | Estados de UI | Vazio, erro, sucesso, vencido, prazo vencido, foco visível, reduced-motion, impressão — testes de componente + screenshot |
| 36 | Golden/diferencial | Relatório textual e veredito conferidos contra cálculo manual no teste de unidade (Anexo III, RBT12 R$ 1,5 mi → 13,62%) |
| 37 | Concorrência/race | Escrita atômica `O_EXCL` + fsync + rename; leitura por descritor único sem TOCTOU (main e scripts de medição) |
| 38 | Proveniência/supply chain | Actions por SHA + `actions.lock` (workflows + dependencies), SBOM, Scorecard, zizmor, dependency-review |
| 39 | Rollback | Estado anterior preservado em quarentena; release é artefato do CI com retenção; drill de restore executado em teste (resolução 23/12/2026): backup restaurado igual ao original e backup inválido recusado mantendo o estado vigente |
| 40 | Docs executáveis | Comandos do README são os scripts reais do `package.json`; CI executa os mesmos |

Histórico: as linhas abertas no nascimento fecharam em 23/12/2026 com teste executando no CI, ver seção de resolução abaixo.

GAPs abertos nesta data: nenhum (resolução ESP-14 2026-12-23, ordem do Manoel: nenhuma pendência).

## Resolução ESP-14 2026-12-23 (frente F, resolução integral)

Linhas GAP fechadas nesta passada: 7, todas com teste novo executando
na suíte que o CI já roda, em `src/lib/__tests__/resolucao-23-12.test.ts`: Integração IPC, Soak, Pentest, Compatibilidade, Dispositivo, Migração/dados, Rollback, mais ESP-16 e ESP-20. Nenhuma linha virou
evidência sem teste executando ou artefato citado. Registro histórico
anterior a esta data fica superado por esta seção.
