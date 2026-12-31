// Simples Híbrido — processo main do Electron.
// Estado (empresa, meses B2B/B2C, parâmetros e checklist) num único JSON
// na pasta de dados do usuário, escrita atômica 0600, validado com Zod
// no main (D2: nunca se confia no renderer). Faturamento e carteira de
// clientes não saem da máquina: a única rede do app empacotado é a
// checagem de atualização nas Releases do GitHub (verificarAtualizacoes).
import { app, BrowserWindow, crashReporter, ipcMain, session, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import { instalarProtocoloApp, registrarEsquemaApp, URL_APP } from './protocolo';
import { closeSync, constants, copyFileSync, fstatSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import {
  canalProtegido, esquemaDeUmArgumento, esquemaSemArgumentos,
  permissaoConcedida, urlSemFragmento,
} from '../src/lib/ipcSeguranca';
import { estadoSchema } from '../src/lib/validate';

// Relatório de falha local (A128, ESP-08): o minidump fica no disco do
// usuário, na pasta de dados do app. uploadToServer false significa
// nenhum envio, nunca; envio futuro só com opt-in explícito do usuário,
// que não existe hoje. Nada sai da máquina.
crashReporter.start({ submitURL: '', uploadToServer: false, compress: true });

const LIMITE_ESTADO_BYTES = 64 * 1024 * 1024;

// Backup/quarentena do estado ilegível: cópia datada ao lado do original,
// criada ANTES de qualquer sobrescrita (auditoria 17/12).
function guardarBackupIlegivel(caminho: string): string {
  const carimbo = new Date().toISOString().replace(/[:.]/g, '-');
  const destino = `${caminho}.ilegivel-${carimbo}-${randomUUID()}.bak`;
  // COPYFILE_EXCL: nunca sobrescreve backup existente nem segue destino
  // plantado entre a escolha do nome e a copia (CWE-367).
  try { copyFileSync(caminho, destino, constants.COPYFILE_EXCL); return destino; } catch { return ''; }
}

// Leitura por descritor unico: fstat e leitura sobre o MESMO fd, sem
// checagem por caminho antes de abrir (js/file-system-race,
// CodeQL #5) e sem ler arquivo acima do teto para a memoria.
function lerEstadoBruto(caminho: string): string | null {
  let fd: number;
  try { fd = openSync(caminho, 'r'); } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw erro;
  }
  try {
    if (fstatSync(fd).size > LIMITE_ESTADO_BYTES) {
      throw new Error('estado acima do limite de tamanho');
    }
    return readFileSync(fd, 'utf-8');
  } finally { closeSync(fd); }
}

// ESP-08 (A159): nenhuma permissão de plataforma é estritamente
// necessária ao produto. Sem câmera, microfone, geolocalização,
// notificação, área de transferência nem dispositivo: arquivo entra e
// sai pelo IPC validado e pelos diálogos nativos. A lista vazia é a
// decisão nomeada; permissão nova só entra aqui com necessidade provada.
const PERMISSOES_NECESSARIAS: readonly string[] = [];

let janelaPrincipal: BrowserWindow | null = null;

function urlPropria(): string {
  return URL_APP;
}

function senderEsperado(): unknown {
  return janelaPrincipal?.webContents ?? null;
}

// Permissão negada por padrão (ESP-08): pedido e checagem síncrona só
// passam para permissão nomeada acima, no quadro principal e na URL
// própria. Todo o resto, inclusive origem estranha e quadro embutido,
// recebe não.
function registrarPermissoesNegadasPorPadrao(): void {
  session.defaultSession.setPermissionRequestHandler((_webContents, permissao, callback, detalhes) => {
    callback(
      permissaoConcedida(permissao, PERMISSOES_NECESSARIAS)
      && detalhes.isMainFrame
      && urlSemFragmento(detalhes.requestingUrl) === urlPropria(),
    );
  });
  session.defaultSession.setPermissionCheckHandler((_webContents, permissao, _origem, detalhes) => (
    permissaoConcedida(permissao, PERMISSOES_NECESSARIAS)
    && detalhes.isMainFrame
    && urlSemFragmento(detalhes.requestingUrl ?? '') === urlPropria()
  ));
}

// Atualização pelo electron-updater nas Releases do GitHub, só no app
// empacotado. Limite honesto, sem fingir assinatura: não há certificado
// de assinatura de código. No Linux, o AppImage baixa o pacote novo e
// confere o sha512 publicado no latest-linux.yml da Release, servido
// por HTTPS pelo GitHub; o pacote deb não se atualiza sozinho e segue
// pela instalação manual da Release. Sem Release publicada ou sem
// rede, a checagem falha em silêncio para o usuário e o app segue
// funcionando local, sem dado do estado na requisição.
function verificarAtualizacoes(): void {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('error', () => {
    // Sem atualização disponível ou sem rede: nada a fazer nesta abertura.
  });
  void autoUpdater.checkForUpdatesAndNotify().catch(() => {
    // Mesmo tratamento do evento de erro acima.
  });
}

function caminhoEstado(): string {
  const dir = app.getPath('userData');
  mkdirSync(dir, { recursive: true });
  return join(dir, 'simples-hibrido-estado.json');
}

function criarJanela(): void {
  const janela = new BrowserWindow({
    width: 1280, height: 900, minWidth: 900, minHeight: 620,
    title: 'Simples Híbrido',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      webSecurity: true, allowRunningInsecureContent: false,
    },
  });
  // Proteção de conteúdo contra captura de tela (ESP-08, A200): a
  // janela exibe faturamento e carteira da empresa, então a captura
  // por outro aplicativo é bloqueada onde o sistema permite, e o
  // estado é conferido logo após ligar. Limite por sistema
  // declarado em docs/DESKTOP.md, sem promessa de bloqueio absoluto.
  janela.setContentProtection(true);
  if (!janela.isContentProtected()) {
    console.error('Proteção de conteúdo da janela não confirmada pelo sistema.');
  }
  // A janela criada é a principal: só o webContents dela chama IPC.
  janelaPrincipal = janela;
  janela.on('closed', () => { if (janelaPrincipal === janela) janelaPrincipal = null; });
  janela.webContents.on('will-navigate', (evento) => evento.preventDefault());
  janela.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'https://github.com/ManoelVictorD/simples-hibrido' || url.startsWith('https://github.com/ManoelVictorD/simples-hibrido/')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  void janela.loadURL(URL_APP);
}

// Instância única (ESP-08): duas instâncias disputando o mesmo JSON de
// estado causariam perda de atualização; a segunda só foca a janela.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const janela = BrowserWindow.getAllWindows()[0];
    if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); }
  });
}

registrarEsquemaApp();

app.whenReady().then(() => {
  instalarProtocoloApp();
  registrarPermissoesNegadasPorPadrao();
  session.defaultSession.webRequest.onHeadersReceived((detalhes, callback) => {
    callback({
      responseHeaders: {
        ...detalhes.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        ],
        'X-Content-Type-Options': ['nosniff'],
        'Referrer-Policy': ['no-referrer'],
      },
    });
  });

  // Todo canal IPC passa pelo canal protegido (A159): remetente no
  // quadro principal da janela principal, na URL própria, e argumento
  // validado por esquema antes de qualquer efeito.
  ipcMain.handle('estado:carregar', canalProtegido(
    { urlPropria, senderEsperado, esquema: esquemaSemArgumentos, recusa: null },
    () => {
    const caminho = caminhoEstado();
    try {
      const bruto = lerEstadoBruto(caminho);
      if (bruto === null) return null;
      const parsed = estadoSchema.safeParse(JSON.parse(bruto));
      if (parsed.success) return parsed.data;
      return { simplesHibridoEstadoIlegivel: true, backup: guardarBackupIlegivel(caminho) };
    } catch {
      return { simplesHibridoEstadoIlegivel: true, backup: guardarBackupIlegivel(caminho) };
    }
    },
  ));

  ipcMain.handle('estado:salvar', canalProtegido(
    {
      urlPropria, senderEsperado,
      esquema: esquemaDeUmArgumento(estadoSchema), recusa: false,
    },
    (_evento, estado) => {
    const conteudo = JSON.stringify(estado);
    if (Buffer.byteLength(conteudo, 'utf-8') > LIMITE_ESTADO_BYTES) return false;
    const caminho = caminhoEstado();
    // Nunca sobrescrever um estado existente ilegível sem backup datado.
    try {
      const brutoAtual = lerEstadoBruto(caminho);
      if (brutoAtual !== null) {
        const atual = estadoSchema.safeParse(JSON.parse(brutoAtual));
        if (!atual.success) guardarBackupIlegivel(caminho);
      }
    } catch { guardarBackupIlegivel(caminho); }
    // Temporario imprevisivel criado com O_EXCL 0600 (symlink plantado
    // nao e seguido), fsync antes do rename atomico.
    const temporario = `${caminho}.tmp-${randomUUID()}`;
    const fd = openSync(temporario, 'wx', 0o600);
    try {
      writeSync(fd, conteudo, null, 'utf-8');
      fsyncSync(fd);
    } finally { closeSync(fd); }
    renameSync(temporario, caminho);
    return true;
    },
  ));

  ipcMain.handle('app:info', canalProtegido(
    {
      urlPropria, senderEsperado, esquema: esquemaSemArgumentos,
      recusa: { version: '', platform: '' },
    },
    () => ({ version: app.getVersion(), platform: process.platform }),
  ));
  criarJanela();
  verificarAtualizacoes();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) criarJanela(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
