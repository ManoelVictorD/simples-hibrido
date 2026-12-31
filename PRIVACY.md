# Privacidade — Simples Híbrido — DAS × regime regular de IBS/CBS, com os números da sua empresa

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.
- **Atualização do app desktop:** o aplicativo empacotado consulta as
  Releases do GitHub para verificar versão nova (electron-updater).
  A requisição leva o endereço IP e a versão do app ao GitHub, sem
  nenhum dado do estado local, que nunca sai da máquina. A demo web
  não faz essa consulta.

## Operador segundo instruções do controlador: 31/12/2026

Com números de cliente, a empresa é controladora e o contador é
operador nos termos do artigo 39 da LGPD. A instrução por operação
está em `docs/INSTRUCOES-CONTROLADOR.md`. A janela principal do
aplicativo desktop exibe faturamento e carteira com proteção de
conteúdo contra captura de tela ligada no processo principal; o
limite de cada sistema fica declarado em `docs/DESKTOP.md`, sem
promessa de bloqueio absoluto.
