# Especialistas por disciplina (ESP-01–21) — Simples Híbrido

Veredito por superfície no nascimento (18/12/2026), amarrado ao HEAD do
log do lote. N/A só por superfície inexistente, com motivo.

| ESP | Disciplina | Veredito | Evidência / motivo |
|---|---|---|---|
| ESP-01 | Produto | PASSA | Dor datada (prazo 20/12/2026 irretratável) e decisão com números reais |
| ESP-02 | Arquitetura | PASSA | Núcleo puro + UI + main endurecido; `docs/architecture.md` |
| ESP-03 | UX/UI | PASSA | Identidade livro-caixa, veredito como foco, estados completos |
| ESP-04 | Front-end | PASSA | React tipado, estado único, console zero, sem monolito |
| ESP-05 | Back-end/API | N/A | Sem servidor nem API — superfície inexistente |
| ESP-06 | Dados/BI | PASSA | Centavos/bp inteiros, cenários e ponto de virada analítico |
| ESP-07 | Mobile | N/A | Produto desktop; demo responsiva conferida nos viewports |
| ESP-08 | Desktop | PASSA | Electron sandbox, IPC validado, pacote AppImage/deb com fumaça no CI |
| ESP-09 | IoT/embarcados | N/A | Sem hardware — superfície inexistente |
| ESP-10 | Cloud/DevOps/SRE | PASSA | Pages workflow, uptime, ZAP, CI completo por SHA + lock |
| ESP-11 | Segurança ofensiva | PASSA | Teste adversário de importação/IPC (`docs/TESTE-ADVERSARIO.md`) |
| ESP-12 | Segurança defensiva/AppSec | PASSA | CSP estrita, Zod nas fronteiras, secret scanning, canário A49 |
| ESP-13 | LGPD/governança de IA Aplicada | PASSA | Dado fiscal 100% local, sem coleta; sem IA no produto |
| ESP-14 | QA | PASSA | Matriz de 40 camadas com ferramenta real e GAPs nomeados |
| ESP-15 | Performance | PASSA | Budget medido 316.411 bytes, teto ratchet 348.000 |
| ESP-16 | Acessibilidade | PASSA | Axe 0 violações, foco visível, AA, reduced-motion |
| ESP-17 | Código limpo | PASSA | Lint/typecheck no CI, núcleo puro, sem código morto conhecido |
| ESP-18 | Docs/DX | PASSA | README pt-BR, matriz, design, arquitetura, changelog |
| ESP-19 | Release/supply chain | PASSA | SBOM, Scorecard, Dependabot com cooldown, actions.lock |
| ESP-20 | Observabilidade | PASSA | Uptime da demo + canário; app local sem telemetria por desenho |
| ESP-21 | ML/IA | N/A | Sem modelo nem inferência — superfície inexistente |
