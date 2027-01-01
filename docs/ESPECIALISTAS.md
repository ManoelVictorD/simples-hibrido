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
| ESP-08 | Desktop | PASSA no gratuito integral; NÃO PASSA só no pago nomeado | Protocolo próprio `simpleshibridoapp://` com fuse de privilégio `file://` desligado provado no binário, permissão negada por padrão, IPC por remetente e esquema (A159) com teste, fuses completos, matriz Windows/macOS/Linux com build e fumaça no CI, updater por Releases com sha512, release com SHA256SUMS + assinatura cosign keyless verificada + SBOM por SO e macOS ad-hoc, tudo aplicado e verificado em 2026-12-21; impossível sem pagar, nomeado com fonte em `docs/DESKTOP.md`: Authenticode Windows (certificado pago; rota gratuita SignPath Foundation exige aplicação do mantenedor) e Developer ID + notarização macOS (Apple Developer Program, US$ 99/ano) |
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

## Elevação aplicada em 2026-12-18 (ESP-01–21 + catálogo de boas práticas)

Aplicado e verificado nesta passada (sem parecer aguardando decisão):
CONTRIBUTING, CODE_OF_CONDUCT, SUPPORT, templates de issue/PR, CODEOWNERS,
ADR 0001, docs/PRODUTO, PRIVACY, SLO/ROLLBACK, release fechada por tag
SemVer com SBOM + atestação (actions por SHA), concurrency nos workflows,
ZAP fail_action, npm ci --ignore-scripts, skip link + foco visível +
movimento reduzido + CSP + lang + safe-area, teclado/lint/format
executáveis, lighthouserc CWV, editorconfig/gitattributes, robots/OG
quando há UI, dicionário de dados quando há dados. Via API: vulnerability
alerts, automated security fixes, private vulnerability reporting, secret
scanning + push protection, code scanning, branch protection
anti-force/delete, topics/homepage/descrição coerentes.
Cofre AES-GCM do estado local web (ESP-13); budget de load 20000→8000ms (ESP-15).
N/A só por superfície inexistente, registrado no relatório do grupo 3.

## Passada ESP-08 em 2026-12-21 (frente D, especialistas ESP-08 a ESP-14)

Aplicado no commit desta passada, que é o novo HEAD ao publicar:
permissão de plataforma negada por padrão com nenhuma permissão
necessária nomeada; validação do remetente de todo canal IPC
(quadro principal, URL própria exata, janela principal, argumento
por esquema) com teste automatizado chamando o canal de origem
estranha, de quadro embutido e com argumento fora do esquema;
fuses do Electron no empacotamento pelo electron-builder;
atualização pelo electron-updater nas Releases do GitHub, com o
workflow de release publicando AppImage, deb, latest-linux.yml e
SBOM. Segue aberto nomeado, sem fingir: assinatura de código (não
há certificado; no Linux o AppImage confere o sha512 do
latest-linux.yml por HTTPS e o deb é manual), alvo e matriz
Windows/macOS no CI e migração da interface de file:// para
protocolo próprio para desligar o fuse de privilégios extras do
file://. Detalhe e prova em `docs/DESKTOP.md`.

## Correção de rótulo em 2026-12-21 (verificação cética independente)

O veredito ESP-08 sai de "PASSA com abertos nomeados" para PARCIAL: permissão e IPC estão aplicados e verificados, mas assinatura de código, matriz Windows/macOS e o privilégio extra de `file://` são núcleo de desktop e seguem abertos nomeados na linha do ESP-08 acima, com dono (passadas ESP-08 dos especialistas) e prazo (2026-12-28). Nenhum código foi alterado nesta correção, só o rótulo honesto.

## Resolução integral ESP-08 em 2026-12-21

Ordem de Manoel: tudo integral, nada pela metade, gratuito sempre.
Fechado nesta passada: interface por protocolo próprio
`simpleshibridoapp://` com o fuse de privilégio extra de `file://`
desligado e provado no binário empacotado nos 3 SOs, matriz
Windows/macOS/Linux de build e fumaça no CI, alvos NSIS/portable,
dmg/zip e AppImage/deb, release com SHA256SUMS, assinatura cosign
keyless verificada, SBOM por SO e proveniência, macOS com
assinatura ad-hoc. O que resta é só o impossível sem pagar,
nomeado com fonte em `docs/DESKTOP.md`: Authenticode e
notarização. Sem prazo escondido e sem PARCIAL disfarçado.

## Passada de especialistas de 31/12/2026: aplicativo desktop de simulação tributária

Base relida antes do push: HEAD `2da9d628f107d70e137616bdd95ed51611d0761e`. Práticas da baseline A200 (estudo de 30/12/2026), uma por disciplina ESP-08 a ESP-14. Veredito por prática com cadeia referência, decisão e evidência; N/A só por superfície inexistente nomeada e buscada neste repositório.

| Prática | Veredito | Referência, decisão e evidência |
|---|---|---|
| ESP-08 Desktop | PASSA | Documentação oficial do Electron, setContentProtection: a única janela, que exibe faturamento e carteira da empresa, liga a proteção contra captura no processo principal e confere isContentProtected, com título sem número da empresa e limite por sistema declarado em docs/DESKTOP.md. Prova em tests/esp-2026-12-31.test.ts. |
| ESP-09 IoT/embarcado | N/A | firmware, ESP32 e MQTT buscados no fonte e no Electron: nenhum aparelho, a única rede é a consulta de atualização às Releases do GitHub. |
| ESP-10 Cloud/DevOps/SRE | N/A | Google SRE Book: aplicativo local e demonstração estática, 0 processos próprios servindo pedido; decisão com gatilho em docs/SLO.md. |
| ESP-11 Segurança ofensiva | N/A | OWASP WSTG-IDNT-04: sem cadastro, conta ou recuperação; a senha do cofre é local e de um único dono, sem rota que responda sobre identificador de pessoa. |
| ESP-12 Defensiva/AppSec | PASSA | NIST SSDF PW.5.1: padrão TypeScript e Electron versionado em docs/CODIFICACAO-SEGURA.md, cobrado por ESLint, tsc, format-check e verificação de fuses. Correção real: override de ws em ^8.23.4, conforme A203, pois a cópia instalada era 8.23.2. |
| ESP-13 Privacidade/LGPD | PASSA | LGPD artigo 39: empresa cliente controladora e contador operador, instrução por operação em docs/INSTRUCOES-CONTROLADOR.md, sem finalidade própria e com recusa de instrução ilícita. |
| ESP-14 QA | PASSA | NASA NPR 7150.2D, MC/DC de remetenteConfiavel: caso base e três recusas de uma condição só no teste novo, 3 de 3 condições independentes. |

## ESP-15 a ESP-21 (2027-01-01)

| Pratica | Veredito | Evidencia nesta passada |
|---|---|---|
| ESP-15 imagem responsiva | N/A | Interface sem imagem de conteudo na pagina; o PNG do repositorio e icone do aplicativo desktop e as demais imagens sao baseline visual. Favicon SVG nao pede srcset. |
| ESP-16 titulo da pagina | PASSA | Titulo unico nomeia a comparacao DAS contra regime regular; preencher numeros da empresa nao troca de vista e nenhum faturamento entra no titulo. |
| ESP-17 excecao nao ignorada | PASSA | Arquivo ilegivel do check-links justificado no lugar; capturas do cofre e do estado ja devolviam desfecho nomeado ou carregavam comentario. |
| ESP-18 ambiente documentado | PASSA | .env.example novo so com ferramentas locais e BASE_URL do k6, registrando que numero da empresa nunca vai para arquivo de ambiente; protecao de .env ja existia. |
| ESP-19 dependency review | PASSA | Dependency review restrita a pull_request, fail-on-severity high, SHA completo conferido no ci.yml. |
| ESP-20 alerta acionavel | PASSA | Regra de chamado ligada a comparacao errada registrada no docs/SLO.md. |
| ESP-21 esquema de modelo | N/A | Comparacao tributaria por formula deterministica sobre os numeros informados; busca sem treino, inferencia, embedding ou biblioteca de modelo. |
