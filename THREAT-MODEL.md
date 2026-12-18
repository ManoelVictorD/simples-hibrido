# Modelo de ameaças — Simples Híbrido

Superfície: aplicativo desktop local (Electron + React) com demo web
estática do mesmo código. Sem servidor, conta, API, banco remoto nem
rede no app. Dado sensível: faturamento e carteira B2B/B2C da empresa,
que nunca saem da máquina. Baseline aplicada: seção 1 (todos) + trilha
Desktop (D1–D5) de `seguranca-baseline-projetos.md` (v2.33, A1–A110);
N/A só por superfície inexistente, com motivo.

## Ativos e fronteiras

- Estado local (empresa, meses, parâmetros, checklist) em JSON 0600 na
  pasta de dados do usuário; demo web usa `localStorage` do navegador.
- Fronteira renderer × main: o renderer é não confiável; o main valida
  o estado com Zod antes de gravar e confere a origem do remetente IPC.
- Entradas não confiáveis: CSV e JSON importados (validados, limitados
  em tamanho/linhas/valores), campos digitados (parse estrito).

## Ameaças e controles (A57–A64)

| Ameaça | Controle |
|---|---|
| Vazamento de faturamento/carteira | Zero rede no app (CSP `connect-src 'none'`), estado local 0600, sem telemetria, exportação só por ação do usuário |
| Renderer comprometido grava estado arbitrário | Validação Zod no main, remetente IPC conferido (`file://…/dist/index.html`), escrita atômica com temporário `O_EXCL` 0600 + fsync + rename |
| Estado ilegível sobrescrito em silêncio | Backup datado de quarentena antes de qualquer sobrescrita; leitura por descritor único (sem TOCTOU) com teto de tamanho |
| CSV/JSON hostil (overflow, valores absurdos, XSS) | Parse estrito, tetos de centavos/bp/linhas, React sem `innerHTML` (guarda de teste reprova), CSP estrita, frame-buster |
| Navegação/janela externa maliciosa | `will-navigate` bloqueado, `setWindowOpenHandler` nega tudo exceto o repositório oficial no navegador do sistema |
| Dependência comprometida | Lockfile, `npm audit`, Socket, Dependabot com cooldown, SBOM, overrides de transitivas vulneráveis, actions por SHA + `actions.lock` |
| Segredo no repositório | Gitleaks (histórico completo, `useDefault = true`), TruffleHog `--verify`, secret scanning + push protection |
| Parâmetro fiscal vencido induz decisão errada | Fonte + data + validade visíveis, banner de vencimento, workflow agendado de frescor; aviso educativo permanente |

## N/A por superfície inexistente

Servidor/API/banco (A24, A31, A37), PWA/cache (A29), container, LLM/MCP
(A59), modelo de ML (A48), domínio próprio (A27): superfícies que este
produto não tem. Improbabilidade nunca é o motivo.

## Canário A49

URL-armadilha plantada em 18/12/2026 (nunca acessada; acesso dispara
alerta ao mantenedor): https://9bnjgatxv13aafd5vma9c9uat.canarytokens.com/
A trava `canary-trava` confere a presença nos dois arquivos sem acessar.
