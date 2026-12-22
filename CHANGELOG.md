# Changelog — Simples Híbrido

## Não lançado

- Correção da fumaça macOS do CI (2026-12-21): o app empacotado
  fechava sozinho na abertura (`Trace/BPT trap: 5`) com
  `productName` acentuado; o nome de empacotamento passou a
  ASCII e o nome acentuado segue como nome de exibição
  (`CFBundleDisplayName`, atalho/desinstalador, DMG, janela).
  A fumaça macOS ganhou diagnóstico de entitlements e de
  relatório de crash, sem afrouxar nenhuma checagem.

## 1.0.0 — 2026-12-18

Nascimento completo (lote GitHub de 18/12/2026, aprovado em 16/12/2026):

- Decisão DAS × regime regular de IBS/CBS (Simples Híbrido, Res. CGSN
  194/2026) para o 1º semestre de 2027, com faturamento mês a mês por
  carteira B2B/B2C (digitado ou CSV), alíquota efetiva por anexo da
  LC 123/2006 ou manual.
- Crédito do cliente B2B em cada regime, crédito extra do híbrido,
  ponto de virada de carteira e de alíquota combinada, cenários
  conservador/base/expansão e checklist do cancelamento até 20/12/2026.
- Parâmetros editáveis com fonte, data e validade (frescor com aviso
  de vencimento); exportar/importar JSON; relatório imprimível.
- Desktop Electron 100% local (estado JSON 0600 validado no main) +
  demo web do mesmo núcleo no GitHub Pages, CSP estrita e zero rede.
- Identidade própria: papel pautado de contador contemporâneo, roxo
  uva profundo e laranja queimado, grade de livro-caixa como layout.
- Piso de nascimento: cobertura com threshold ratchet, mutação Stryker
  com break, axe 0 violações, regressão visual em 3 viewports com
  baselines versionadas, budget de performance, console silencioso
  provado, CI completo de segurança e canário A49 plantado.
