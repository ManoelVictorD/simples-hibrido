// Simples Híbrido — preload (contextBridge, baseline D2).
import { contextBridge, ipcRenderer } from 'electron';

const api = {
  carregarEstado: (): Promise<unknown> => ipcRenderer.invoke('estado:carregar'),
  salvarEstado: (estado: unknown): Promise<boolean> => ipcRenderer.invoke('estado:salvar', estado),
  infoApp: (): Promise<{ version: string; platform: string }> => ipcRenderer.invoke('app:info'),
};

contextBridge.exposeInMainWorld('simplesHibrido', api);
