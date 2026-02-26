import React, { useState, useEffect } from 'react';
import { BrowserRouter, useLocation, matchPath } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider } from './store/AppContext';
import Layout from './components/Layout';
import ChatPage from './pages/ChatPage';
import EditorPage from './pages/EditorPage';
import SettingsPage from './pages/SettingsPage';

const queryClient = new QueryClient();

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const AppContent: React.FC<{ theme: 'light' | 'dark' }> = ({ theme }) => {
  const location = useLocation();
  const isChat = location.pathname === '/';
  const isSettings = location.pathname === '/settings';
  
  // 匹配编辑器路径，获取 ID
  const editorMatch = matchPath('/editor/:id', location.pathname);
  const isEditor = location.pathname === '/editor' || !!editorMatch;
  const editorId = editorMatch?.params.id || null;

  return (
    <Layout theme={theme}>
      <div style={{ display: isChat ? 'block' : 'none', height: '100%' }}>
        <ChatPage />
      </div>
      <div style={{ display: isEditor ? 'block' : 'none', height: '100%' }}>
        <EditorPage documentId={editorId} />
      </div>
      <div style={{ display: isSettings ? 'block' : 'none', height: '100%' }}>
        <SettingsPage />
      </div>
    </Layout>
  );
};

const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(isDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <AppContent theme={theme} />
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
};

export default App;
