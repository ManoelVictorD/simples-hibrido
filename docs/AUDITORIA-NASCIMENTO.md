# Auditoria de nascimento — Simples Híbrido (18/12/2026)

Gate de nascimento A77 + piso dos 694 + design/QA A92–A97 + auditores
AUD-01–09, conferidos item a item antes de declarar publicado.
Vereditos amarrados ao HEAD do nascimento; push novo invalida o afetado.

| Item | Veredito | Evidência |
|---|---|---|
| Identidade própria + tokens (A92) | PASSA | Uva/laranja/pauta em `src/index.css`, `docs/DESIGN.md`, teste de personalidade |
| Hierarquia/contraste AA (A93) | PASSA | Axe 0 violações nos 3 viewports; foco visível; corpo 16px |
| Screenshot 3 viewports olhado (A94) | PASSA | 1440×900, 1024×768, 900×620 olhados: zero sobreposição/corte/overflow |
| Estados completos/extremos (A95) | PASSA | Vazio/erro/sucesso/vencido/foco/reduced-motion/print; tetos de entrada |
| Gate visual+axe+console (A96) | PASSA | `elevacao-ui` verde (diff 0,000%), console-check 0 mensagens/0 rede externa |
| Evidência amarrada ao HEAD (A97) | PASSA | Este documento + log do lote com SHA, runs e números medidos |
| Coverage threshold ratchet | PASSA | 89/78/86/91 (local 91,01/79,86/87,35/92,53; CI menor) |
| Mutação com break | PASSA | Stryker semanal + manual; score/break no log do lote |
| Performance budget | PASSA | 316.411 bytes medidos, budget 348.000 |
| Frescor de dados | PASSA | Fonte/data/validade + banner + `frescor-dados.yml` agendado |
| innerHTML seguro | PASSA | Zero em `src/`; guarda de teste reprova |
| UI sem monolito | PASSA | `App.tsx` ≤ 500 linhas; guarda ≤ 800 |
| Canário A49 | PASSA | Plantado em 18/12/2026, URL no README + THREAT-MODEL, nunca acessada |
| CI completo | PASSA | Lint/typecheck/testes/build/pacote/CodeQL/Semgrep/Trivy/Gitleaks/TruffleHog/Scorecard/Socket/ZAP/SBOM/zizmor/actions.lock |

## AUD-01–09

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Livro-caixa uva/laranja distinto do holerite do modelo e dos vizinhos do lote; teste de personalidade |
| AUD-02 Layout visual | PASSA | 3 screenshots olhados com rubrica: sem sobreposição, corte, overflow ou texto fora de card |
| AUD-03 UX/responsivo | PASSA | Tarefa principal (digitar/importar → veredito → checklist → relatório) executada no console-check e nos testes |
| AUD-04 Acessibilidade/performance | PASSA | Axe 0, foco visível, budget medido, alvos ≥ 44px |
| AUD-05 Front-end | PASSA | Estado único, sem efeito de sincronização, console zero, sem monolito |
| AUD-06 Back-end | N/A | Sem servidor/API/banco — superfície inexistente; main do Electron validado como fronteira |
| AUD-07 Full-stack | N/A | Sem integração remota; contrato interno Zod testado |
| AUD-08 Arsenal/referências | PASSA | Tabela referência→decisão→evidência em `AUDITORIA-ESPECIALIZADA.md` |
| AUD-09 Cético independente | PASSA | Ressalvas honestas: parâmetros ilustrativos datados, GAPs nomeados com dono/prazo na matriz, nenhum número fiscal apresentado como oficial |
