# Arquitetura — Simples Híbrido

Desktop local/offline (Electron + React + Vite + TypeScript) com demo
web estática do mesmo código no GitHub Pages. Sem servidor, conta, API
ou rede: o cálculo inteiro roda na máquina do usuário.

```
src/lib/core.ts      núcleo puro: anexos LC 123, simulação DAS × híbrido,
                     ponto de virada, cenários, CSV, relatório (centavos/bp)
src/lib/validate.ts  schemas Zod do estado (renderer e main compartilham)
src/App.tsx          interface livro-caixa (≤500 linhas), estados completos
src/index.css        tokens de identidade + layout + impressão
electron/main.ts     janela endurecida, IPC validado, estado JSON 0600
                     com escrita atômica e quarentena de ilegível
electron/preload.ts  contextBridge mínima (carregar/salvar/info)
scripts/             gate visual (axe/visual/budget) e console silencioso
tests/               personalidade e guarda dos 3 viewports + baselines
```

Decisões:

- **Dinheiro em centavos inteiros, alíquotas em pontos-base**: nenhum
  float de dinheiro; arredondamento half-up ao centavo em `aplicarBp`.
- **Parâmetros como dado, não código**: alíquotas, repartição, fonte,
  data e validade vivem no estado editável — a regra fiscal muda sem
  release, e o frescor é visível (banner de vencimento).
- **Renderer não confiável**: `contextIsolation`, `sandbox`, sem
  `nodeIntegration`; main revalida com Zod e confere o remetente IPC.
- **Zero rede por desenho**: CSP `default-src 'none'` +
  `connect-src 'none'` na demo e no Electron; navegação bloqueada.
- **Mesmo núcleo, duas superfícies**: a demo web prova o produto sem
  instalar; o desktop guarda o estado em arquivo local 0600.

Referência → decisão → evidência: ver `docs/AUDITORIA-ESPECIALIZADA.md`
(AUD-08) e `docs/ESPECIALISTAS.md`.
