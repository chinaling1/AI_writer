import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/constants';

const api = {
  ai: {
    sendMessage: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.AI.SEND_MESSAGE, data),
    streamMessage: (data: unknown, callback: (chunk: string) => void) => {
      const handler = (_event: unknown, chunk: string) => callback(chunk);
      ipcRenderer.on(IPC_CHANNELS.AI.STREAM_MESSAGE, handler);
      ipcRenderer.invoke(IPC_CHANNELS.AI.SEND_MESSAGE, data);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.AI.STREAM_MESSAGE, handler);
    },
    stopStream: () => ipcRenderer.invoke(IPC_CHANNELS.AI.STOP_STREAM),
    getProviders: () => ipcRenderer.invoke(IPC_CHANNELS.AI.GET_PROVIDERS),
    saveProvider: (provider: unknown) => ipcRenderer.invoke(IPC_CHANNELS.AI.SAVE_PROVIDER, provider),
    deleteProvider: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.AI.DELETE_PROVIDER, id),
    testConnection: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.AI.TEST_CONNECTION, id),
  },
  file: {
    open: () => ipcRenderer.invoke(IPC_CHANNELS.FILE.OPEN),
    save: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.FILE.SAVE, data),
    export: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.FILE.EXPORT, data),
    readContent: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE.READ_CONTENT, filePath),
    getRecent: () => ipcRenderer.invoke(IPC_CHANNELS.FILE.GET_RECENT),
  },
  document: {
    create: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DOCUMENT.CREATE, data),
    load: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.DOCUMENT.LOAD, id),
    save: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DOCUMENT.SAVE, data),
    exportDocx: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DOCUMENT.EXPORT_DOCX, data),
    exportLatex: (data: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DOCUMENT.EXPORT_LATEX, data),
    import: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.DOCUMENT.IMPORT, filePath),
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS.GET),
    set: (settings: unknown) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS.SET, settings),
    reset: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS.RESET),
  },
  prompt: {
    optimize: (prompt: string) => ipcRenderer.invoke(IPC_CHANNELS.PROMPT.OPTIMIZE, prompt),
    getTemplates: () => ipcRenderer.invoke(IPC_CHANNELS.PROMPT.GET_TEMPLATES),
    saveTemplate: (template: unknown) => ipcRenderer.invoke(IPC_CHANNELS.PROMPT.SAVE_TEMPLATE, template),
  },
  dialog: {
    showOpen: (options: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG.SHOW_OPEN, options),
    showSave: (options: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG.SHOW_SAVE, options),
    showMessage: (options: unknown) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG.SHOW_MESSAGE, options),
  },
  knowledge: {
    getAll: () => ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.GET_ALL),
    get: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.GET, id),
    create: (data: { name: string; description?: string }) => 
      ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.CREATE, data),
    update: (id: string, data: Record<string, unknown>) => 
      ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.UPDATE, id, data),
    delete: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.DELETE, id),
    addDocument: (knowledgeBaseId: string, document: Record<string, unknown>) => 
      ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.ADD_DOCUMENT, knowledgeBaseId, document),
    removeDocument: (knowledgeBaseId: string, documentId: string) => 
      ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.REMOVE_DOCUMENT, knowledgeBaseId, documentId),
    search: (query: string, knowledgeBaseId?: string) => 
      ipcRenderer.invoke(IPC_CHANNELS.KNOWLEDGE.SEARCH, query, knowledgeBaseId),
  },
  paper: {
    importBibTeX: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.PAPER.IMPORT_BIBTEX, filePath),
    importRIS: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.PAPER.IMPORT_RIS, filePath),
    importPDF: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.PAPER.IMPORT_PDF, filePath),
    analyze: (text: string, filename?: string) => 
      ipcRenderer.invoke(IPC_CHANNELS.PAPER.ANALYZE, text, filename),
    getReferences: () => ipcRenderer.invoke(IPC_CHANNELS.PAPER.GET_REFERENCES),
    saveReference: (reference: Record<string, unknown>) => 
      ipcRenderer.invoke(IPC_CHANNELS.PAPER.SAVE_REFERENCE, reference),
    deleteReference: (id: string) => ipcRenderer.invoke(IPC_CHANNELS.PAPER.DELETE_REFERENCE, id),
  },
  platform: process.platform,
};

contextBridge.exposeInMainWorld('electronAPI', api);

export type ElectronAPI = typeof api;
