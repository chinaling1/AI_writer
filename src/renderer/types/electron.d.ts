import type { AIProvider, Document, KnowledgeBase, PaperReference, PromptTemplate, AppSettings, DocumentContent, ChatSession, Message } from '@shared/types';

export interface ElectronAPI {
  ai: {
    sendMessage: (params: { providerId: string; messages: Array<{ role: string; content: string }> }) => Promise<{ content: string }>;
    streamMessage: (params: { providerId: string; messages: Array<{ role: string; content: string }> }, onChunk: (chunk: string) => void) => Promise<void>;
    stopStream: () => void;
    getProviders: () => Promise<AIProvider[]>;
    saveProvider: (provider: Partial<AIProvider>) => Promise<AIProvider>;
    deleteProvider: (id: string) => Promise<void>;
    testConnection: (providerId: string) => Promise<boolean>;
  };
  document: {
    create: (doc: Partial<Document>) => Promise<Document>;
    load: (id: string) => Promise<Document | null>;
    save: (doc: Partial<Document> & { id?: string }) => Promise<Document>;
    exportDocx: (params: { title: string; content: DocumentContent }) => Promise<void>;
    exportLatex: (params: { title: string; content: DocumentContent }) => Promise<void>;
    import: () => Promise<{ id: string; title: string; content: DocumentContent } | null>;
  };
  chat: {
    getAll: () => Promise<ChatSession[]>;
    get: (id: string) => Promise<ChatSession | null>;
    save: (session: Partial<ChatSession> & { id?: string }) => Promise<ChatSession>;
    delete: (id: string) => Promise<void>;
  };
  file: {
    open: (options?: { filters?: Array<{ name: string; extensions: string[] }> }) => Promise<string | null>;
    save: (content: string, defaultPath?: string) => Promise<boolean>;
    readContent: (path: string) => Promise<string>;
    getRecent: () => Promise<Array<{ path: string; name: string; lastOpened: number }>>;
  };
  settings: {
    get: () => Promise<AppSettings>;
    set: (settings: Partial<AppSettings>) => Promise<void>;
    reset: () => Promise<void>;
  };
  knowledge: {
    getAll: () => Promise<KnowledgeBase[]>;
    get: (id: string) => Promise<KnowledgeBase | null>;
    create: (kb: Partial<KnowledgeBase>) => Promise<KnowledgeBase>;
    update: (kb: KnowledgeBase) => Promise<void>;
    delete: (id: string) => Promise<void>;
    addDocument: (kbId: string, doc: { name: string; content: string }) => Promise<void>;
    removeDocument: (kbId: string, docId: string) => Promise<void>;
    search: (query: string, kbId?: string) => Promise<Array<{ doc: { name: string; content: string }; score: number }>>;
  };
  paper: {
    importBibtex: (content: string) => Promise<PaperReference[]>;
    importRis: (content: string) => Promise<PaperReference[]>;
    importPdf: (path: string) => Promise<{ text: string; analysis?: Record<string, unknown> }>;
    analyze: (text: string) => Promise<Record<string, unknown>>;
    getReferences: () => Promise<PaperReference[]>;
    saveReference: (ref: PaperReference) => Promise<void>;
    deleteReference: (id: string) => Promise<void>;
  };
  prompt: {
    optimize: (prompt: string) => Promise<{ optimized: string; suggestions: string[] }>;
    getTemplates: () => Promise<PromptTemplate[]>;
    saveTemplate: (template: PromptTemplate) => Promise<void>;
  };
  dialog: {
    showOpen: (options?: { filters?: Array<{ name: string; extensions: string[] }> }) => Promise<string[] | null>;
    showSave: (defaultPath?: string) => Promise<string | null>;
    showMessage: (options: { type: 'info' | 'warning' | 'error'; title: string; message: string }) => Promise<void>;
  };
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
