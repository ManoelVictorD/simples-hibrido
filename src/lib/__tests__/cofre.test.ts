import { describe, it, expect, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { cifrarComChave, cifrarTexto, decifrarComChave, decifrarTexto, ehCifrado } from '../cofre';

describe('cofre local (ESP-13)', () => {
  it('cifra e decifra com AES-GCM; texto claro não vaza no salvo', async () => {
    const chave = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const salvo = await cifrarComChave(chave, '{"nome":"Empresa Secreta"}');
    expect(ehCifrado(salvo)).toBe(true);
    expect(salvo).not.toContain('Empresa Secreta');
    expect(await decifrarComChave(chave, salvo)).toBe('{"nome":"Empresa Secreta"}');
    expect(ehCifrado('{"nome":"x"}')).toBe(false);
  });

  it('regressao cobertura CI 19/12/2026: ehCifrado recusa JSON invalido e formas erradas', () => {
    expect(ehCifrado('nao e json')).toBe(false);
    expect(ehCifrado('null')).toBe(false);
    expect(ehCifrado('{"__cofre":2,"iv":"a","ct":"b"}')).toBe(false);
    expect(ehCifrado('{"__cofre":1,"iv":1,"ct":"b"}')).toBe(false);
    expect(ehCifrado('{"__cofre":1,"iv":"a"}')).toBe(false);
  });

  // Um unico teste sequencial: os cenarios trocam o global indexedDB e
  // nao podem concorrer entre si.
  it('regressao cobertura CI 19/12/2026: chave do aparelho, degradacao e erros do IndexedDB', async () => {
    const idbReal = globalThis.indexedDB;
    const db = `cofre-teste-${Date.now()}`;
    const salvo = await cifrarTexto('{"nome":"Empresa Secreta"}', db);
    expect(ehCifrado(salvo)).toBe(true);
    expect(salvo).not.toContain('Empresa Secreta');
    expect(await decifrarTexto(salvo, db)).toBe('{"nome":"Empresa Secreta"}');
    // Segunda gravacao reusa a chave ja guardada no aparelho.
    const salvo2 = await cifrarTexto('outro estado', db);
    expect(await decifrarTexto(salvo2, db)).toBe('outro estado');
    // Legado em claro nao e tratado como cifrado.
    expect(await decifrarTexto('{"nome":"x"}', db)).toBeNull();

    // Sem IndexedDB: degrada sem perder o estado.
    vi.stubGlobal('indexedDB', undefined);
    try {
      expect(await cifrarTexto('estado em claro', 'cofre-sem-idb')).toBe('estado em claro');
      const cifrado = JSON.stringify({ __cofre: 1, iv: 'AAAAAAAAAAAAAAAA', ct: 'AAAA' });
      expect(await decifrarTexto(cifrado, 'cofre-sem-idb')).toBeNull();
    } finally {
      vi.stubGlobal('indexedDB', idbReal);
    }

    // Erro de versao do IndexedDB: degrada sem perder o estado.
    const dbVersao = `cofre-versao-${Date.now()}`;
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open(dbVersao, 2);
      req.onupgradeneeded = () => req.result.createObjectStore('chaves');
      req.onsuccess = () => { req.result.close(); resolve(); };
      req.onerror = () => reject(req.error);
    });
    expect(await cifrarTexto('estado preservado', dbVersao)).toBe('estado preservado');

    type Req = { result?: unknown; error?: Error | null; onsuccess?: () => void; onerror?: () => void; onupgradeneeded?: () => void };
    // Erro na leitura da chave (get.onerror).
    const getReq: Req = { result: null, error: new Error('leitura falhou') };
    const store = { get: () => getReq, put: () => undefined };
    const tx: Req & { objectStore: () => typeof store } = { objectStore: () => store };
    const req: Req = { result: { transaction: () => tx } };
    vi.stubGlobal('indexedDB', { open: () => { setTimeout(() => { req.onsuccess?.(); setTimeout(() => getReq.onerror?.(), 0); }, 0); return req; } });
    try {
      expect(await cifrarTexto('estado preservado', 'cofre-get-erro')).toBe('estado preservado');
    } finally {
      vi.stubGlobal('indexedDB', idbReal);
    }
    // Erro na transacao ao guardar a chave nova (tx.onerror).
    const getReq2: Req = { result: null, error: null };
    const store2 = { get: () => getReq2, put: () => { setTimeout(() => tx2.onerror?.(), 0); } };
    const tx2: Req & { objectStore: () => typeof store2 } = { error: new Error('transacao falhou'), objectStore: () => store2 };
    const req2: Req = { result: { transaction: () => tx2 } };
    vi.stubGlobal('indexedDB', { open: () => { setTimeout(() => { req2.onsuccess?.(); setTimeout(() => getReq2.onsuccess?.(), 0); }, 0); return req2; } });
    try {
      expect(await cifrarTexto('estado preservado', 'cofre-tx-erro')).toBe('estado preservado');
    } finally {
      vi.stubGlobal('indexedDB', idbReal);
    }
  });
});
