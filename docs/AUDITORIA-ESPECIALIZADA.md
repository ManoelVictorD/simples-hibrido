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
