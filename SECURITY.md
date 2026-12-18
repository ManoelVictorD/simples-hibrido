# Política de segurança — Simples Híbrido

## Reportar vulnerabilidade

Use o relato privado do GitHub:
https://github.com/ManoelVictorD/simples-hibrido/security/advisories/new
(Private Vulnerability Reporting habilitado). Não abra issue pública com
detalhes exploráveis antes da correção. Resposta inicial em até 7 dias.

## Escopo

Aplicativo desktop local (Electron) e demo web estática do mesmo código.
O produto não tem servidor, conta nem rede: faturamento e carteira
B2B/B2C ficam na máquina do usuário. Achados de maior interesse:
escape do renderer para o main, escrita de arquivo fora da pasta de
dados, injeção via CSV/JSON importado e vazamento por rede.

## Práticas

CI com CodeQL (security-extended), Semgrep, Trivy, Gitleaks,
TruffleHog, Scorecard, Socket, ZAP na demo, SBOM CycloneDX,
dependency-review e zizmor; actions fixadas por SHA com `actions.lock`;
Dependabot (alerts + security updates, cooldown 7d/30d major); secret
scanning + push protection; branch protection no `main`. Modelo de
ameaças em `THREAT-MODEL.md`; resposta a incidente em
`docs/INCIDENT-RESPONSE.md`.
