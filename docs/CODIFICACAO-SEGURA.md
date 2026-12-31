# Padrão de codificação segura: Simples Híbrido

Versão 1, 31/12/2026. Referência: NIST SP 800-218 (SSDF 1.1),
prática PW.5.1, padrão de codificação segura por linguagem.

## TypeScript da interface e do Electron (src/, electron/, tests/)

1. Canal IPC só pelo canal protegido de `src/lib/ipcSeguranca.ts`:
   remetente no quadro principal, URL própria, mesmo webContents e
   argumento validado por esquema antes de qualquer efeito.
2. Estado da empresa fica local e cifrado pelo cofre quando a
   senha é definida; número de faturamento nunca vai para registro,
   título de janela ou notificação.
3. Importação de JSON passa por `importarJSON` com validação de
   forma e faixa; arquivo fora do esquema é recusado inteiro, sem
   aproveitar pedaço.
4. Link externo só para o repositório do projeto, aberto fora do
   aplicativo; navegação dentro da janela é sempre recusada.
5. Erro mostra mensagem curta em português, sem pilha, caminho ou
   conteúdo do estado local.

## Ferramenta que cobra o padrão

ESLint com `eslint.config.mjs`, `tsc` nos projetos da interface e
do Electron, `scripts/format-check.mjs` e `scripts/verificar-fuses.mjs`
no CI. O teste `tests/esp-2026-12-31.test.ts` confere a presença
das peças e da proteção de conteúdo da janela.
