# SLO e recuperação — Simples Híbrido — DAS × regime regular de IBS/CBS, com os números da sua empresa

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Caixa-preta e caixa-branca: decisão de 31/12/2026 (ESP-10)

Não há serviço em produção voltado a quem usa: o aplicativo roda
na máquina do contador e a demonstração web é estática, 0 processos
próprios servindo pedido. Sem sintoma de servidor para sondar de
fora nem métrica interna de processo, o monitoramento caixa-preta
combinado ao caixa-branca não tem superfície. Gatilho nomeado: se
nascer serviço hospedado de simulação, entram sonda externa,
métrica interna e regra de chamado antes da estreia.
