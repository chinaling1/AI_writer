import React, { useState, ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Layout.css';

interface LayoutProps {
  children: ReactNode;
  theme: 'light' | 'dark';
}

const Layout: React.FC<LayoutProps> = ({ children, theme: _theme }) => {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const navItems = [
    { path: '/', icon: '💬', label: 'AI对话' },
    { path: '/editor', icon: '📄', label: '文档编辑' },
    { path: '/settings', icon: '⚙️', label: '设置' },
  ];

  return (
    <div className="layout">
      <div className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">📝</span>
            {!sidebarCollapsed && <span className="logo-text">AI文档编辑器</span>}
          </div>
          <button 
            className="collapse-btn"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>
        
        <nav className="nav-menu">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {!sidebarCollapsed && <span className="nav-label">{item.label}</span>}
            </Link>
          ))}
        </nav>
      </div>

      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <h1 className="page-title">
              {navItems.find(item => item.path === location.pathname)?.label || 'AI文档编辑器'}
            </h1>
          </div>
          <div className="header-right">
            <div className="window-controls">
              <button className="window-btn minimize">─</button>
              <button className="window-btn maximize">□</button>
              <button className="window-btn close">×</button>
            </div>
          </div>
        </header>
        
        <main className="content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
