# Runbook de operação: Simples Híbrido : DAS  regime regular de IBSCBS com os números da sua empresa

Procedimento derivado do README, dos workflows em `.github/workflows/`,
de `docs/SLO.md` e de `docs/ROLLBACK.md` deste repositório (ESP-20,
resolução 23/12/2026). Nada aqui foi inventado: sem endpoint, contato
ou etapa que o repositório não tenha.

## Escopo

A Receita Federal alertou em dezembro de 2026: termina em 20/12/2026 o prazo para cancelar a opção pelo Simples Nacional 2027 e a opção pelo regime regular de IBS/CBS do 1º semestre de 2027 (o chamado Simples Híbrido, Resolução CGSN nº 194/2026). O cancelamento é irretratável para o período : e a maioria das empresas decide sem comparar o DAS com o regime regular usando o faturamento e a carteira B2B/B2C reais. O crédito que o cliente B2B aproveita no regime regular, que muda a conta, não entra na decisão.

## Subida local

```bash
npm run dev
npm run start
npm test
npm run build
npm run preview
```

Os comandos são os scripts reais do repositório; o detalhe de cada um
está no `README.md`. Segredo nunca vai para o repositório nem para
issue pública.

## Publicação

Push na branch principal dispara os workflows: `canary-trava.yml`, `ci.yml`, `frescor-dados.yml`, `mutacao.yml`, `pages.yml`, `release.yml`, `scorecard.yml`, `secret-scan.yml`, `socket.yml`, `uptime.yml`, `zap.yml`. O workflow `pages.yml` publica o site em https://manoelvictord.github.io/simples-hibrido/ . Não publique com CI vermelho; correção entra pelo fluxo normal.

## Saúde e verificação

Objetivo: demonstração/serviço disponível e íntegro; orçamento de erro mensal de 1% das verificações de uptime (quando há uptime). Detecção: workflow de uptime/console do CI; falha abre alerta e só fecha com recuperação verificada, nunca por silêncio. Recuperação: rollback pela release anterior (docs/ROLLBACK.md); dado local do usuário não é tocado pela recuperação. Confira também a demonstração ou o serviço abrindo, o console
limpo e a suíte verde no commit publicado. Falha de uptime só fecha
com recuperação verificada, nunca por silêncio.

## Incidente

- Registre o observado, o commit em produção e o horário antes de
  corrigir. Correção entra pelo fluxo normal, com CI verde, nunca por
  edição direta no artefato publicado.
- Dado ou resultado errado: reproduza com a entrada informada e
  corrija a regra ou a base com fonte e data, registrando no
  `CHANGELOG.md`.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md`.
- Roteiro geral em `docs/INCIDENT-RESPONSE.md`.

## Rollback

- Identifique a última release/tag boa (GitHub Releases).
- Restaure o artefato dela (Pages: redeploy do commit da tag; serviço: imagem/binário da release) sem tocar dado do usuário.
- Verifique: demonstração abrindo, console limpo, suíte verde no commit restaurado.
- Registre causa e correção no CHANGELOG antes de nova release. Drill: exercitar este roteiro a cada release maior.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.
- Exercite este roteiro a cada release maior, como pede
  `docs/ROLLBACK.md`.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona do repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não ha plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo fora de `SUPPORT.md` e `docs/SLO.md`.
