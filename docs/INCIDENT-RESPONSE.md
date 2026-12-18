# Resposta a incidente — Simples Híbrido

Produto local sem servidor: incidente típico é vulnerabilidade no app
ou na demo, dependência comprometida ou canário A49 disparado.

1. **Detectar**: canário A49 (alerta ao mantenedor), Dependabot/CodeQL/
   Scorecard, relato privado (PVR) ou uptime da demo.
2. **Conter**: se a demo estiver comprometida, despublicar o Pages e
   revogar o artefato; se for dependência, fixar versão corrigida com
   override + lock regenerado. O app local não recebe comando remoto:
   a contenção é a release corrigida.
3. **Corrigir**: correção mínima com teste de regressão que reprova
   antes e passa depois; CI completo verde no novo HEAD.
4. **Comunicar**: advisory no GitHub com impacto e versão corrigida;
   changelog atualizado. Sem dado de usuário em servidor, não há
   vazamento central a notificar — declarar isso com evidência.
5. **Aprender**: causa raiz vira classe de falha/detector e item de
   baseline na mesma passada; estado local ilegível já tem quarentena
   datada para forense sem sobrescrita.
