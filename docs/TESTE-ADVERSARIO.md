# Teste adversário — Simples Híbrido (A21)

Tentativas executadas contra o nascimento (18/12/2026), sobre a
evidência bruta — não sobre resumo:

| Ataque tentado | Resultado |
|---|---|
| CSV com valores negativos, texto, overflow e linhas malformadas | Erro por linha, nenhum mês inventado, estado preservado (teste de unidade + fuzz) |
| JSON gigante, quebrado ou fora do schema | Recusado com `null`, UI mostra erro sem alterar o estado |
| Payload `<img onerror>` em empresa/fonte/checklist | React escapa; `innerHTML` proibido por guarda; CSP `default-src 'none'` |
| Alíquotas extremas (0% e 100%) e receita zero | Sem NaN, sem divisão por zero, veredito coerente (fuzz 200 casos) |
| Renderer chamando IPC com estado arbitrário | Main revalida com Zod e confere remetente `file://…/dist/index.html` |
| Estado local corrompido | Quarentena datada antes de sobrescrever; leitura por descritor com teto |
| Link externo/janela nova a partir da demo | Navegação bloqueada; só o repositório oficial abre no navegador |
| Parâmetro fiscal vencido apresentado como atual | Banner de vencimento + workflow de frescor reprova |
| Decisão fiscal tratada como oficial | Aviso educativo permanente; parâmetros rotulados ilustrativos com fonte/data |

Achados abertos: nenhum bloqueante; GAPs de cobertura nomeados na
matriz (IPC real, soak, pentest dedicado) com dono e prazo.
