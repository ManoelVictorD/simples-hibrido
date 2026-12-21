import { useEffect, useMemo, useState } from 'react';
import {
  cenarios, diasParaPrazo, estadoExemplo, estadoVazio, formatarBp, formatarReais,
  importarCsv, parametrosVencidos, parseReais, relatorioTexto, simular,
  type Anexo, type Estado,
} from './lib/core';
import { estadoSchema, importarJSON } from './lib/validate';
import { cifrarTexto, decifrarTexto, ehCifrado } from './lib/cofre';

declare global {
  interface Window {
    simplesHibrido?: {
      carregarEstado: () => Promise<unknown>;
      salvarEstado: (estado: unknown) => Promise<boolean>;
      infoApp: () => Promise<{ version: string; platform: string }>;
    };
  }
}

const CHAVE_LOCAL = 'simples-hibrido-estado-v1';
const hojeIso = () => new Date().toISOString().slice(0, 10);

function CampoReais(props: {
  rotulo: string; centavos: number; aoMudar: (centavos: number) => void; id: string;
}) {
  const [texto, setTexto] = useState((props.centavos / 100).toFixed(2).replace('.', ','));
  return (
    <div className="campo">
      <label htmlFor={props.id}>{props.rotulo}</label>
      <input id={props.id} inputMode="decimal" value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => { const v = parseReais(texto); if (v !== null) props.aoMudar(v); else setTexto((props.centavos / 100).toFixed(2).replace('.', ',')); }} />
    </div>
  );
}

function CampoPercentual(props: {
  rotulo: string; bp: number; aoMudar: (bp: number) => void; id: string; ajuda?: string;
}) {
  const [texto, setTexto] = useState((props.bp / 100).toFixed(2).replace('.', ','));
  return (
    <div className="campo">
      <label htmlFor={props.id}>{props.rotulo} (%)</label>
      <input id={props.id} inputMode="decimal" value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => {
          const v = Number(texto.replace(',', '.'));
          if (Number.isFinite(v) && v >= 0 && v <= 100) props.aoMudar(Math.round(v * 100));
          else setTexto((props.bp / 100).toFixed(2).replace('.', ','));
        }} />
      {props.ajuda ? <small>{props.ajuda}</small> : null}
    </div>
  );
}


// Estado de carregamento (A95/F75): enquanto o estado salvo (Electron
// ou localStorage) não chega, a grade mostra skeleton com a mesma
// estrutura e alturas reservadas dos cartões reais — sem layout shift
// e sem exibir números do exemplo como se fossem os salvos.
function EsqueletoCarregando() {
  return (
    <>
      <div className="esqueleto esqueleto-aviso" aria-hidden="true" />
      <p className="carregando" role="status" aria-label="Carregando os números salvos">Carregando os números salvos…</p>
      <div className="grade" aria-hidden="true">
        {[0, 1, 2].map((cartao) => (
          <section key={cartao} className={`cartao esqueleto-cartao esqueleto-cartao-${cartao}`}>
            <div className="esqueleto esqueleto-titulo" />
            {Array.from({ length: 7 }, (_, linha) => (
              <div key={linha} className={`esqueleto esqueleto-linha${linha % 3 === 2 ? ' curta' : ''}`} />
            ))}
          </section>
        ))}
      </div>
    </>
  );
}

export default function App() {
  const [estado, setEstado] = useState<Estado>(() => estadoExemplo());
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [csv, setCsv] = useState('mes;b2b;b2c\n2027-01;84000,00;36000,00');
  const [jsonTexto, setJsonTexto] = useState('');
  const [mostrarRelatorio, setMostrarRelatorio] = useState(false);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        if (window.simplesHibrido) {
          const bruto = await window.simplesHibrido.carregarEstado();
          const parsed = estadoSchema.safeParse(bruto);
          if (vivo && parsed.success) setEstado(parsed.data);
        } else {
          const bruto = window.localStorage.getItem(CHAVE_LOCAL);
          const claro = bruto && ehCifrado(bruto) ? await decifrarTexto(bruto, 'cofre-simples-hibrido') : bruto;
          if (claro) {
            const parsed = estadoSchema.safeParse(JSON.parse(claro));
            if (vivo && parsed.success) setEstado(parsed.data);
          }
        }
      } catch { /* estado ilegível: mantém o exemplo rotulado */ }
      if (vivo) setCarregado(true);
    })();
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    if (!carregado) return;
    const t = setTimeout(() => {
      if (window.simplesHibrido) void window.simplesHibrido.salvarEstado(estado);
      else {
        void cifrarTexto(JSON.stringify(estado), 'cofre-simples-hibrido').then((cifrado) => {
          try { window.localStorage.setItem(CHAVE_LOCAL, cifrado); } catch { /* sem espaço */ }
        });
      }
    }, 400);
    return () => clearTimeout(t);
  }, [estado, carregado]);

  const resultado = useMemo(() => simular(estado), [estado]);
  const listaCenarios = useMemo(() => cenarios(estado), [estado]);
  const dias = diasParaPrazo(hojeIso());
  const vencido = parametrosVencidos(estado.parametros, hojeIso());
  const maiorBarra = Math.max(resultado.dasTotalCentavos, resultado.hibridoTotalCentavos, resultado.creditoExtraClienteCentavos, 1);
  const feitos = estado.checklist.filter((i) => i.feito).length;

  const mudarParam = (campo: keyof Estado['parametros'], valor: number | string) =>
    setEstado((e) => ({ ...e, parametros: { ...e.parametros, [campo]: valor } }));

  const importarCsvAgora = () => {
    const { meses, erros } = importarCsv(csv);
    if (meses.length === 0) { setErro(erros.join(' ') || 'Nenhuma linha válida no CSV.'); setMensagem(''); return; }
    setEstado((e) => ({ ...e, meses }));
    setErro(erros.join(' '));
    setMensagem(`Meses importados: ${meses.length}.`);
  };

  const exportarJson = () => {
    const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'simples-hibrido-estado.json'; a.click();
    URL.revokeObjectURL(url);
    setMensagem('Estado exportado em JSON (nada saiu da máquina além do arquivo que você salvou).');
  };

  const importarJsonAgora = () => {
    const parsed = importarJSON(jsonTexto);
    if (!parsed) { setErro('JSON inválido ou fora do formato esperado. Nada foi alterado.'); return; }
    setEstado(parsed); setErro(''); setMensagem('Estado importado do JSON.');
  };

  const vereditoTexto = resultado.veredito === 'hibrido'
    ? 'O híbrido compensa nestes números'
    : resultado.veredito === 'das'
      ? 'Manter IBS/CBS dentro do DAS compensa nestes números'
      : 'Empate nestes números';

  return (
    <main id="conteudo" tabIndex={-1} className="pagina" aria-busy={!carregado}>
      <header className="cabecalho">
        <div>
          <h1>Simples <span className="hibrido">Híbrido</span></h1>
          <p>
            DAS × regime regular de IBS/CBS no 1º semestre de 2027, com o faturamento
            e a carteira B2B/B2C da sua empresa — incluindo o crédito que o cliente
            B2B aproveita. Tudo local: nenhum número sai desta máquina.
          </p>
        </div>
        <div className="prazo" role="status">
          <strong>{dias >= 0 ? `${dias} dia${dias === 1 ? '' : 's'}` : 'prazo vencido'}</strong>
          <span>para cancelar a opção até 20/12/2026 (irretratável no período)</span>
        </div>
      </header>

      {!carregado ? <EsqueletoCarregando /> : (<>
      <div className={vencido ? 'aviso vencido' : 'aviso'} role="note">
        Simulação educativa com parâmetros editáveis — não substitui contador nem a
        legislação vigente. Fonte dos parâmetros: {estado.parametros.fonte} ·
        atualizados em {estado.parametros.atualizadoEm} · validade {estado.parametros.validade}
        {vencido ? ' — PARÂMETROS VENCIDOS: atualize antes de decidir.' : '.'}
      </div>
      {mensagem ? <p className="sucesso" role="status">{mensagem}</p> : null}
      {erro ? <p className="erro" role="alert">{erro}</p> : null}

      <div className="grade">
        <section className="cartao" aria-labelledby="titulo-empresa">
          <h2 id="titulo-empresa">Livro-caixa da empresa</h2>
          <div className="campo">
            <label htmlFor="empresa">Empresa</label>
            <input id="empresa" value={estado.empresa} maxLength={120}
              onChange={(e) => setEstado((s) => ({ ...s, empresa: e.target.value }))} />
          </div>
          <div className="dupla">
            <div className="campo">
              <label htmlFor="anexo">Anexo do Simples</label>
              <select id="anexo" value={estado.anexo}
                onChange={(e) => setEstado((s) => ({ ...s, anexo: e.target.value as Anexo }))}>
                {(['I', 'II', 'III', 'IV', 'V'] as Anexo[]).map((a) => <option key={a} value={a}>Anexo {a}</option>)}
              </select>
            </div>
            <CampoReais key={'rbt12-' + estado.rbt12Centavos} id="rbt12" rotulo="Receita bruta 12 meses (R$)" centavos={estado.rbt12Centavos}
              aoMudar={(v) => setEstado((s) => ({ ...s, rbt12Centavos: v }))} />
          </div>
          <h3>Receita prevista por mês e tipo de cliente</h3>
          <table>
            <thead><tr><th>Mês</th><th className="numero">B2B (R$)</th><th className="numero">B2C (R$)</th></tr></thead>
            <tbody>
              {estado.meses.map((m, i) => (
                <tr key={m.mes}>
                  <td>{m.mes}</td>
                  {(['b2bCentavos', 'b2cCentavos'] as const).map((campo) => (
                    <td key={campo}>
                      <input aria-label={`${campo === 'b2bCentavos' ? 'B2B' : 'B2C'} de ${m.mes}`}
                        inputMode="decimal" defaultValue={(m[campo] / 100).toFixed(2).replace('.', ',')}
                        key={`${m.mes}-${campo}-${m[campo]}`}
                        onBlur={(e) => {
                          const v = parseReais(e.target.value);
                          if (v === null) { e.target.value = (m[campo] / 100).toFixed(2).replace('.', ','); return; }
                          setEstado((s) => ({ ...s, meses: s.meses.map((x, j) => (j === i ? { ...x, [campo]: v } : x)) }));
                        }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="campo" style={{ marginTop: 16 }}>
            <label htmlFor="csv">Importar meses em CSV (mes;b2b;b2c)</label>
            <textarea id="csv" rows={4} value={csv} onChange={(e) => setCsv(e.target.value)} />
          </div>
          <div className="acoes nao-imprimir">
            <button type="button" onClick={importarCsvAgora}>Importar CSV</button>
            <button type="button" className="secundario" onClick={() => { setEstado(estadoExemplo()); setMensagem('Exemplo fictício carregado.'); }}>Exemplo fictício</button>
            <button type="button" className="secundario" onClick={() => { setEstado(estadoVazio()); setMensagem('Folha em branco: digite os números da empresa.'); }}>Começar do zero</button>
          </div>
          {resultado.receitaCentavos === 0 ? (
            <p className="vazio">Nenhuma receita digitada ainda — preencha os meses ou importe o CSV para ver a decisão.</p>
          ) : null}
        </section>

        <section className="cartao" aria-labelledby="titulo-decisao">
          <h2 id="titulo-decisao">A decisão, com os seus números</h2>
          <div className={`veredito ${resultado.veredito}`}>
            <span className="rotulo">Veredito da simulação · 1º semestre de 2027</span>
            <p className="grande">{vereditoTexto}</p>
            <p>
              Diferença líquida de {formatarReais(Math.abs(resultado.diferencaLiquidaCentavos))} no semestre
              (caixa {formatarReais(resultado.diferencaCaixaCentavos)} menos o valor do crédito extra ao cliente B2B).
            </p>
          </div>
          <div className="barras" aria-label="Comparação de custos do semestre">
            {[
              ['DAS (IBS/CBS dentro)', resultado.dasTotalCentavos, 'das'],
              ['Híbrido (regime regular)', resultado.hibridoTotalCentavos, 'hibrido'],
              ['Crédito extra ao cliente B2B', resultado.creditoExtraClienteCentavos, 'credito'],
            ].map(([rotulo, valor, classe]) => (
              <div className="barra-linha" key={rotulo as string}>
                <span>{rotulo}</span>
                <div className="barra-trilho">
                  <div className={`barra ${classe}`} style={{ width: `${Math.max(0, ((valor as number) / maiorBarra) * 100)}%` }} />
                </div>
                <span className="valor">{formatarReais(valor as number)}</span>
              </div>
            ))}
          </div>
          <div className="kpis">
            <div className="kpi"><span className="rotulo">Receita do semestre</span><div className="valor">{formatarReais(resultado.receitaCentavos)}</div></div>
            <div className="kpi"><span className="rotulo">Carteira B2B</span><div className="valor">{formatarBp(resultado.participacaoB2bBp)}</div></div>
            <div className="kpi"><span className="rotulo">Alíquota efetiva DAS</span><div className="valor">{formatarBp(resultado.dasEfetivaBp)}</div></div>
            <div className="kpi"><span className="rotulo">IBS/CBS líquido</span><div className="valor">{formatarReais(resultado.ibsCbsLiquidoCentavos)}</div></div>
          </div>
          <h3>Ponto de virada da carteira</h3>
          <div className="medidor" aria-hidden="true">
            <div className="marcador" style={{ left: `${resultado.participacaoB2bBp / 100}%` }} />
            {resultado.pontoViradaB2bBp !== null && resultado.pontoViradaB2bBp > 0
              ? <div className="virada" style={{ left: `${resultado.pontoViradaB2bBp / 100}%` }} /> : null}
          </div>
          <div className="legenda-medidor"><span>0% B2B</span><span>sua carteira: {formatarBp(resultado.participacaoB2bBp)}</span><span>100% B2B</span></div>
          <p>
            {resultado.pontoViradaB2bBp === null
              ? 'Não há virada entre 0% e 100% de B2B nestes parâmetros: o crédito extra não cobre a diferença de caixa.'
              : resultado.pontoViradaB2bBp === 0
                ? 'O híbrido já empata ou vence no caixa, mesmo sem cliente B2B.'
                : `A partir de ${formatarBp(resultado.pontoViradaB2bBp)} de receita B2B, o valor do crédito extra cobre a diferença de caixa.`}
            {resultado.pontoViradaAliquotaBp !== null
              ? ` Alíquota combinada IBS+CBS de virada: ${formatarBp(resultado.pontoViradaAliquotaBp)}.` : ''}
          </p>
          <h3>Detalhe do semestre</h3>
          <table>
            <tbody>
              <tr><td>DAS total (IBS/CBS dentro)</td><td className="numero">{formatarReais(resultado.dasTotalCentavos)}</td></tr>
              <tr><td>DAS sem IBS/CBS (híbrido)</td><td className="numero">{formatarReais(resultado.dasSemIbsCbsCentavos)}</td></tr>
              <tr><td>IBS/CBS bruto no regime regular</td><td className="numero">{formatarReais(resultado.ibsCbsBrutoCentavos)}</td></tr>
              <tr><td>Crédito das entradas (compras)</td><td className="numero">−{formatarReais(resultado.creditoEntradasCentavos)}</td></tr>
              <tr><td>Crédito do cliente B2B no DAS</td><td className="numero">{formatarReais(resultado.creditoClienteDasCentavos)}</td></tr>
              <tr><td>Crédito do cliente B2B no híbrido</td><td className="numero">{formatarReais(resultado.creditoClienteHibridoCentavos)}</td></tr>
            </tbody>
          </table>
          <h3>Cenários</h3>
          <table>
            <thead><tr><th>Cenário</th><th className="numero">Diferença líquida</th><th>Veredito</th></tr></thead>
            <tbody>
              {listaCenarios.map((c) => (
                <tr key={c.nome}>
                  <td><strong>{c.nome}</strong><br /><small>{c.descricao}</small></td>
                  <td className="numero">{formatarReais(c.resultado.diferencaLiquidaCentavos)}</td>
                  <td>{c.resultado.veredito === 'hibrido' ? 'Híbrido' : c.resultado.veredito === 'das' ? 'DAS' : 'Empate'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="acoes nao-imprimir">
            <button type="button" onClick={() => setMostrarRelatorio((v) => !v)}>
              {mostrarRelatorio ? 'Ocultar relatório' : 'Relatório imprimível'}
            </button>
            <button type="button" className="secundario" onClick={() => window.print()}>Imprimir</button>
          </div>
          {mostrarRelatorio ? <pre className="relatorio" style={{ marginTop: 16 }}>{relatorioTexto(estado, resultado)}</pre> : null}
        </section>

        <section className="cartao" aria-labelledby="titulo-parametros">
          <h2 id="titulo-parametros">Parâmetros com fonte e data</h2>
          <CampoPercentual key={'dasEfetivaBp-' + estado.parametros.dasEfetivaBp} id="das-efetiva" rotulo="Alíquota efetiva do DAS (0 = pelo anexo)" bp={estado.parametros.dasEfetivaBp}
            aoMudar={(v) => mudarParam('dasEfetivaBp', v)} />
          <div className="dupla">
            <CampoPercentual key={'ibsBp-' + estado.parametros.ibsBp} id="ibs" rotulo="IBS" bp={estado.parametros.ibsBp} aoMudar={(v) => mudarParam('ibsBp', v)} />
            <CampoPercentual key={'cbsBp-' + estado.parametros.cbsBp} id="cbs" rotulo="CBS" bp={estado.parametros.cbsBp} aoMudar={(v) => mudarParam('cbsBp', v)} />
          </div>
          <CampoPercentual key={'reparticaoIbsCbsBp-' + estado.parametros.reparticaoIbsCbsBp} id="reparticao" rotulo="Parcela IBS/CBS dentro do DAS" bp={estado.parametros.reparticaoIbsCbsBp}
            aoMudar={(v) => mudarParam('reparticaoIbsCbsBp', v)} ajuda="Percentual da alíquota efetiva que corresponde a IBS+CBS na repartição do DAS." />
          <div className="dupla">
            <CampoPercentual key={'comprasBp-' + estado.parametros.comprasBp} id="compras" rotulo="Compras com crédito / receita" bp={estado.parametros.comprasBp}
              aoMudar={(v) => mudarParam('comprasBp', v)} />
            <CampoPercentual key={'aproveitamentoClienteBp-' + estado.parametros.aproveitamentoClienteBp} id="aproveitamento" rotulo="Aproveitamento do cliente B2B" bp={estado.parametros.aproveitamentoClienteBp}
              aoMudar={(v) => mudarParam('aproveitamentoClienteBp', v)} />
          </div>
          <CampoPercentual key={'valorCreditoBp-' + estado.parametros.valorCreditoBp} id="valor-credito" rotulo="Valor do crédito extra para a empresa" bp={estado.parametros.valorCreditoBp}
            aoMudar={(v) => mudarParam('valorCreditoBp', v)}
            ajuda="Quanto do crédito extra vira preço, retenção ou desconto que a empresa captura." />
          <div className="campo">
            <label htmlFor="fonte">Fonte dos parâmetros</label>
            <textarea id="fonte" rows={3} value={estado.parametros.fonte} maxLength={400}
              onChange={(e) => mudarParam('fonte', e.target.value)} />
          </div>
          <div className="dupla">
            <div className="campo">
              <label htmlFor="atualizado">Atualizados em</label>
              <input id="atualizado" type="date" value={estado.parametros.atualizadoEm}
                onChange={(e) => mudarParam('atualizadoEm', e.target.value)} />
            </div>
            <div className="campo">
              <label htmlFor="validade">Validade</label>
              <input id="validade" type="date" value={estado.parametros.validade}
                onChange={(e) => mudarParam('validade', e.target.value)} />
            </div>
          </div>

          <h3>Checklist do cancelamento ({feitos}/{estado.checklist.length})</h3>
          <ul className="checklist">
            {estado.checklist.map((item, i) => (
              <li key={item.id}>
                <input type="checkbox" checked={item.feito} aria-label={`Marcar: ${item.descricao}`}
                  onChange={(e) => setEstado((s) => ({
                    ...s, checklist: s.checklist.map((x, j) => (j === i ? { ...x, feito: e.target.checked } : x)),
                  }))} />
                <div>
                  <span className={item.feito ? 'feito' : ''}>{item.descricao}</span>
                  <input type="text" placeholder="Responsável" aria-label={`Responsável: ${item.descricao}`}
                    value={item.responsavel} maxLength={80}
                    onChange={(e) => setEstado((s) => ({
                      ...s, checklist: s.checklist.map((x, j) => (j === i ? { ...x, responsavel: e.target.value } : x)),
                    }))} />
                </div>
              </li>
            ))}
          </ul>

          <h3>Exportar e importar (JSON)</h3>
          <div className="campo">
            <label htmlFor="json">Estado em JSON</label>
            <textarea id="json" rows={4} value={jsonTexto} onChange={(e) => setJsonTexto(e.target.value)}
              placeholder="Cole aqui um estado exportado para importar" />
          </div>
          <div className="acoes nao-imprimir">
            <button type="button" onClick={exportarJson}>Exportar JSON</button>
            <button type="button" className="secundario" onClick={importarJsonAgora}>Importar JSON</button>
          </div>
        </section>
      </div>
      </>)}

      <footer className="rodape">
        <p>
          Simples Híbrido — aplicativo desktop local e gratuito, com demo web do mesmo núcleo.
          Não acessa o Portal do Simples Nacional, não protocola cancelamento e não envia
          dado algum: a decisão e o protocolo são seus, com o contador. Código aberto (MIT).
        </p>
      </footer>
    </main>
  );
}
