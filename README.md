# Simples Híbrido — DAS × regime regular de IBS/CBS, com os números da sua empresa

A Receita Federal alertou em dezembro de 2026: termina em **20/12/2026** o
prazo para cancelar a opção pelo Simples Nacional 2027 e a opção pelo
regime regular de IBS/CBS do 1º semestre de 2027 (o chamado Simples
Híbrido, Resolução CGSN nº 194/2026). O cancelamento é **irretratável
para o período** — e a maioria das empresas decide sem comparar o DAS
com o regime regular usando o faturamento e a carteira B2B/B2C reais.
O crédito que o cliente B2B aproveita no regime regular, que muda a
conta, não entra na decisão.

O **Simples Híbrido** é um aplicativo desktop local (os seus números
não saem da máquina) que faz essa comparação com os seus números:

- **Faturamento por tipo de cliente**: receita prevista mês a mês,
  separada em B2B e B2C, digitada ou importada em CSV (`mes;b2b;b2c`).
- **DAS × regime regular no 1º semestre de 2027**: DAS pela alíquota
  efetiva do anexo (I–V, tabela da LC 123/2006) ou manual; híbrido =
  DAS sem a parcela de IBS/CBS + IBS/CBS líquido dos créditos de entrada.
- **Efeito do crédito ao cliente B2B**: quanto crédito o cliente
  aproveita em cada regime, o crédito extra do híbrido e quanto dele
  vira valor para a empresa (preço, retenção, desconto).
- **Ponto de virada**: a participação B2B (e a alíquota combinada
  IBS+CBS) a partir da qual a decisão inverte, num medidor visual.
- **Cenários**: conservador, base e expansão B2B, lado a lado.
- **Checklist do cancelamento** antes de 20/12/2026, com responsável.
- **Exportar/importar JSON** e **relatório imprimível** da decisão.
- **Parâmetros editáveis com fonte, data e validade**: alíquotas de
  IBS/CBS, repartição dentro do DAS, compras com crédito e
  aproveitamento do cliente — com aviso quando vencem (frescor).

> **Aviso honesto:** é uma simulação educativa. Os parâmetros de
> nascimento são ilustrativos e datados; substitua pelas alíquotas
> oficiais vigentes e valide a decisão com o contador. O aplicativo não
> acessa o Portal do Simples Nacional e não protocola cancelamento.

**Demo web do mesmo núcleo:** https://manoelvictord.github.io/simples-hibrido/
(o produto é o desktop; a demo roda o mesmo código no navegador, sem
enviar dado algum — CSP `connect-src 'none'`).

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baseline-desktop.png)

## Como rodar

Requer Node.js ≥ 24.24.0.

```bash
npm ci
npm run dev          # demo web local (Vite)
npm run dev:electron # aplicativo desktop (Electron)
npm run dist         # instaladores Linux (AppImage + deb) em release/
```

## Qualidade (nascimento completo, 18/12/2026)

- Testes: unidade, componente, fuzz/propriedades (fast-check), guardas
  de elevação e personalidade — `npm test`.
- Cobertura com threshold ratchet medido — `npm run test:coverage`
  (statements 89, branches 78, functions 86, lines 91 — menor medição local×CI).
- Mutação Stryker com break — `npm run test:mutation` (semanal no CI).
- Gate visual: axe (0 violações), regressão visual com baselines
  versionadas em 1440×900, 1024×768 e 900×620 e budget de performance
  — `npm run test:ui-elevacao`.
- Console totalmente silencioso provado em Chromium headless —
  `npm run console-check`.
- CI completo: lint, typecheck, testes, build, pacote Electron com
  teste de fumaça, CodeQL, Semgrep, Trivy, Gitleaks, TruffleHog,
  Scorecard, Socket, ZAP, SBOM, dependency-review e zizmor, com
  actions fixadas por SHA (`actions.lock`).

Detalhes em `docs/MATRIZ-TESTES.md`, `docs/DESIGN.md`,
`docs/AUDITORIA-NASCIMENTO.md`, `docs/AUDITORIA-ESPECIALIZADA.md` e
`docs/ESPECIALISTAS.md`. Modelo de ameaças em `THREAT-MODEL.md`.

## Privacidade e segurança

Faturamento e carteira de clientes nunca saem da máquina: a única
requisição de rede do app empacotado é a checagem de atualização nas
Releases do GitHub, sem dado do estado, e o estado fica num JSON
local com permissão 0600 validado por schema no processo principal, e a demo web
tem CSP estrita. Importações (CSV/JSON) são validadas e limitadas;
nenhum HTML de usuário é injetado (`innerHTML` proibido por guarda de
teste). Veja `SECURITY.md` para reportar vulnerabilidades.

Canário de detecção (A49): https://9bnjgatxv13aafd5vma9c9uat.canarytokens.com/
— URL-armadilha; não acesse.

## Licença

MIT — veja `LICENSE`. Feito por Manoel Victor Duarte.

## Como usar

```bash
npm ci --ignore-scripts
npm start
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
