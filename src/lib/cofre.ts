// Cofre local (ESP-13/LGPD): cifra em repouso do estado salvo no
// navegador. AES-GCM 256 com chave NÃO extraível guardada no IndexedDB
// do aparelho — o localStorage guarda só o texto cifrado. Protege contra
// leitura casual do perfil/backup; não substitui a segurança do aparelho
// desbloqueado (quem roda código na página lê o estado em memória).
// Sem WebCrypto/IndexedDB (ambiente de teste, contexto inseguro), devolve
// o texto como está para o app nunca perder o estado (degradação A10),
// e o legado em claro é migrado na primeira gravação.
const enc = new TextEncoder();
const dec = new TextDecoder();

function paraB64(buf: ArrayBuffer | Uint8Array) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}
function deB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function ehCifrado(bruto: string): boolean {
  try {
    const o = JSON.parse(bruto);
    return Boolean(o) && o.__cofre === 1 && typeof o.iv === 'string' && typeof o.ct === 'string';
  } catch { return false; }
}

export async function cifrarComChave(chave: CryptoKey, texto: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, enc.encode(texto));
  return JSON.stringify({ __cofre: 1, iv: paraB64(iv), ct: paraB64(ct) });
}

export async function decifrarComChave(chave: CryptoKey, bruto: string): Promise<string> {
  const o = JSON.parse(bruto);
  const claro = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: deB64(o.iv) as BufferSource }, chave, deB64(o.ct));
  return dec.decode(claro);
}

function abrirBanco(dbNome: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbNome, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('chaves');
    req.onerror = () => reject(req.error ?? new Error('IndexedDB falhou'));
    req.onsuccess = () => resolve(req.result);
  });
}

function lerChave(db: IDBDatabase): Promise<CryptoKey | null> {
  return new Promise((resolve, reject) => {
    const get = db.transaction('chaves', 'readonly').objectStore('chaves').get('principal');
    get.onsuccess = () => resolve((get.result as CryptoKey | undefined) ?? null);
    get.onerror = () => reject(get.error ?? new Error('IndexedDB falhou'));
  });
}

function guardarChave(db: IDBDatabase, chave: CryptoKey): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('chaves', 'readwrite');
    tx.objectStore('chaves').put(chave as unknown as IDBValidKey, 'principal');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB falhou'));
  });
}

async function chaveDoAparelho(dbNome: string): Promise<CryptoKey> {
  if (typeof indexedDB === 'undefined' || !crypto?.subtle) {
    throw new Error('WebCrypto/IndexedDB indisponível');
  }
  const db = await abrirBanco(dbNome);
  const existente = await lerChave(db);
  if (existente) return existente;
  // Gerar a chave fora de transacao aberta: aguardar o WebCrypto dentro
  // do onsuccess deixava a transacao inativa e o put reprovava de forma
  // intermitente, degradando para texto em claro (CI 19/12/2026).
  const chave = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await guardarChave(db, chave);
  return chave;
}

export async function cifrarTexto(texto: string, dbNome: string): Promise<string> {
  try {
    return await cifrarComChave(await chaveDoAparelho(dbNome), texto);
  } catch { return texto; }
}

export async function decifrarTexto(bruto: string, dbNome: string): Promise<string | null> {
  if (!ehCifrado(bruto)) return null;
  try {
    return await decifrarComChave(await chaveDoAparelho(dbNome), bruto);
  } catch { return null; }
}
