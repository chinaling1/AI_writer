import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { AIProvider, ChatSession, Document, AppSettings } from '@shared/types';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  language: 'zh-CN',
  defaultProvider: '',
  autoSave: true,
  autoSaveInterval: 30000,
  exportFormat: 'docx',
  latexTemplate: 'article',
};

const mockAPI = {
  settings: {
    get: async (): Promise<AppSettings> => DEFAULT_SETTINGS,
    set: async (): Promise<void> => {},
    reset: async (): Promise<AppSettings> => DEFAULT_SETTINGS,
  },
  ai: {
    getProviders: async (): Promise<AIProvider[]> => [],
    sendMessage: async () => ({ content: '模拟响应' }),
    saveProvider: async (p: Partial<AIProvider>) => ({ ...p, id: 'mock' } as AIProvider),
    deleteProvider: async () => {},
    testConnection: async () => false,
    stopStream: async () => {},
    streamMessage: async () => {},
  },
  chat: {
    getAll: async (): Promise<ChatSession[]> => [],
    get: async (): Promise<ChatSession | null> => null,
    save: async (data: Partial<ChatSession> & { id?: string }): Promise<ChatSession> => ({
      id: data.id || 'mock',
      title: data.title || '新对话',
      messages: data.messages || [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      providerId: data.providerId || '',
    }),
    delete: async () => {},
  },
  document: {
    create: async (data: Partial<Document>): Promise<Document> => ({
      id: 'mock',
      title: data.title || '未命名',
      content: data.content || { sections: [], metadata: {} },
      createdAt: Date.now(),
      updatedAt: Date.now(),
      format: 'docx',
    }),
    load: async (): Promise<Document | null> => null,
    save: async (data: Partial<Document> & { id?: string }): Promise<Document> => ({
      id: data.id || 'mock',
      title: data.title || '未命名',
      content: data.content || { sections: [], metadata: {} },
      createdAt: Date.now(),
      updatedAt: Date.now(),
      format: 'docx',
    }),
    exportDocx: async () => {},
    exportLatex: async () => '',
    import: async () => null,
  },
};

const isElectron = typeof window !== 'undefined' && window.electronAPI;
const api = isElectron ? window.electronAPI! : mockAPI;

interface AppContextType {
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  providers: AIProvider[];
  loadProviders: () => Promise<void>;
  currentSession: ChatSession | null;
  setCurrentSession: (session: ChatSession | null) => void;
  currentDocument: Document | null;
  setCurrentDocument: (doc: Document | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  theme: 'light' | 'dark';
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const [currentDocument, setCurrentDocument] = useState<Document | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const init = async () => {
      try {
        const loadedSettings = await api.settings.get();
        setSettings(loadedSettings);
      } catch (e) {
        console.error('Failed to load settings:', e);
      }
      
      try {
        const loadedProviders = await api.ai.getProviders();
        setProviders(loadedProviders);
      } catch (e) {
        console.error('Failed to load providers:', e);
      }
    };
    init();
  }, []);

  useEffect(() => {
    const updateTheme = () => {
      let newTheme: 'light' | 'dark';
      if (settings.theme === 'system') {
        newTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      } else {
        newTheme = settings.theme;
      }
      setTheme(newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
    };

    updateTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', updateTheme);
    return () => mediaQuery.removeEventListener('change', updateTheme);
  }, [settings.theme]);

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    try {
      await api.settings.set(newSettings);
      setSettings(prev => ({ ...prev, ...newSettings }));
    } catch (e) {
      console.error('Failed to update settings:', e);
    }
  };

  const loadProviders = async () => {
    try {
      const loaded = await api.ai.getProviders();
      setProviders(loaded);
    } catch (e) {
      console.error('Failed to load providers:', e);
    }
  };

  const contextValue = React.useMemo(() => ({
    settings,
    updateSettings,
    providers,
    loadProviders,
    currentSession,
    setCurrentSession,
    currentDocument,
    setCurrentDocument,
    isLoading,
    setIsLoading,
    theme,
  }), [settings, providers, currentSession, currentDocument, isLoading, theme]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}

export { api };
