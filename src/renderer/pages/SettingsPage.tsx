import React, { useState, useEffect } from 'react';
import { useApp, api } from '../store/AppContext';
import type { AIProvider } from '@shared/types';
import { AI_MODELS } from '@shared/constants';
import './SettingsPage.css';

const SettingsPage: React.FC = () => {
  const { settings, updateSettings, providers, loadProviders } = useApp();
  const [activeTab, setActiveTab] = useState<'general' | 'ai' | 'export'>('general');
  const [localSettings, setLocalSettings] = useState(settings);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [newProvider, setNewProvider] = useState<Partial<AIProvider>>({
    type: 'openai',
    name: '',
    apiKey: '',
    model: '',
    enabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  useEffect(() => {
    loadProviders();
  }, [loadProviders]);

  const showSaveSuccess = (msg: string) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(''), 2000);
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await updateSettings(localSettings);
      showSaveSuccess('设置已保存');
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('保存设置失败');
    } finally {
      setSaving(false);
    }
  };

  const handleAddProvider = async () => {
    if (!newProvider.name || !newProvider.apiKey || !newProvider.model) {
      alert('请填写完整信息');
      return;
    }
    
    setSaving(true);
    try {
      // 1. 保存提供商
      await api.ai.saveProvider({
        name: newProvider.name,
        type: newProvider.type || 'openai',
        apiKey: newProvider.apiKey,
        model: newProvider.model,
        enabled: true,
      });

      // 2. 刷新列表
      await loadProviders();
      
      // 3. 重置表单
      setShowAddProvider(false);
      setNewProvider({
        type: 'openai',
        name: '',
        apiKey: '',
        model: '',
        enabled: true,
      });
      
      showSaveSuccess('AI服务已添加');
    } catch (error) {
      console.error('Failed to add provider:', error);
      alert('添加AI服务失败: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProvider = async (id: string) => {
    if (!confirm('确定要删除此AI服务吗？')) return;
    try {
      await api.ai.deleteProvider(id);
      await loadProviders();
      showSaveSuccess('AI服务已删除');
    } catch (error) {
      console.error('Failed to delete provider:', error);
      alert('删除AI服务失败');
    }
  };

  const handleToggleProvider = async (provider: AIProvider) => {
    try {
      await api.ai.saveProvider({ ...provider, enabled: !provider.enabled });
      await loadProviders();
    } catch (error) {
      console.error('Failed to toggle provider:', error);
    }
  };

  const getModelsForType = (type: AIProvider['type']) => {
    return AI_MODELS[type] || [];
  };

  return (
    <div className="settings-page">
      <div className="settings-container">
        <div className="settings-tabs">
          <button
            className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            ⚙️ 通用设置
          </button>
          <button
            className={`tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
            onClick={() => setActiveTab('ai')}
          >
            🤖 AI服务
          </button>
          <button
            className={`tab-btn ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            📤 导出设置
          </button>
        </div>

        {saveMessage && (
          <div className="save-message success">
            {saveMessage}
          </div>
        )}

        <div className="settings-content">
          {activeTab === 'general' && (
            <div className="settings-section">
              <h3>外观</h3>
              <div className="setting-item">
                <label>主题</label>
                <select
                  value={localSettings.theme}
                  onChange={(e) => setLocalSettings({ ...localSettings, theme: e.target.value as typeof localSettings.theme })}
                >
                  <option value="system">跟随系统</option>
                  <option value="light">浅色</option>
                  <option value="dark">深色</option>
                </select>
              </div>
              <div className="setting-item">
                <label>语言</label>
                <select
                  value={localSettings.language}
                  onChange={(e) => setLocalSettings({ ...localSettings, language: e.target.value as typeof localSettings.language })}
                >
                  <option value="zh-CN">简体中文</option>
                  <option value="en-US">English</option>
                </select>
              </div>

              <h3>自动保存</h3>
              <div className="setting-item">
                <label>启用自动保存</label>
                <input
                  type="checkbox"
                  checked={localSettings.autoSave}
                  onChange={(e) => setLocalSettings({ ...localSettings, autoSave: e.target.checked })}
                />
              </div>

              <div className="settings-actions">
                <button className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
                  {saving ? '保存中...' : '保存设置'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'ai' && (
            <div className="settings-section">
              <div className="section-header">
                <h3>AI服务提供商</h3>
                <button className="btn btn-primary" onClick={() => setShowAddProvider(true)}>
                  + 添加服务
                </button>
              </div>

              <div className="providers-list">
                {providers.length === 0 ? (
                  <div className="empty-providers">
                    <p>暂无AI服务，请添加一个</p>
                  </div>
                ) : (
                  providers.map(provider => (
                    <div key={provider.id} className="provider-card">
                      <div className="provider-info">
                        <span className="provider-name">{provider.name}</span>
                        <span className="provider-model">{provider.model}</span>
                        <span 
                          className={`provider-status ${provider.enabled ? 'enabled' : 'disabled'}`}
                          onClick={() => handleToggleProvider(provider)}
                          style={{ cursor: 'pointer' }}
                        >
                          {provider.enabled ? '已启用' : '已禁用'}
                        </span>
                      </div>
                      <div className="provider-actions">
                        <button
                          className="btn btn-ghost delete-btn"
                          onClick={() => handleDeleteProvider(provider.id)}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {showAddProvider && (
                <div className="modal-overlay">
                  <div className="modal">
                    <div className="modal-header">
                      <h3>添加AI服务</h3>
                      <button className="btn btn-ghost" onClick={() => setShowAddProvider(false)}>×</button>
                    </div>
                    <div className="modal-content">
                      <div className="form-item">
                        <label>服务类型</label>
                        <select
                          value={newProvider.type}
                          onChange={(e) => {
                            const type = e.target.value as AIProvider['type'];
                            setNewProvider({
                              ...newProvider,
                              type,
                              model: getModelsForType(type)[0]?.id || '',
                            });
                          }}
                        >
                          <option value="openai">OpenAI</option>
                          <option value="zhipu">智谱AI (GLM)</option>
                          <option value="wenxin">文心一言</option>
                          <option value="qwen">通义千问</option>
                          <option value="deepseek">DeepSeek</option>
                          <option value="doubao">豆包 (字节跳动)</option>
                          <option value="custom">自定义</option>
                        </select>
                      </div>
                      <div className="form-item">
                        <label>服务名称</label>
                        <input
                          type="text"
                          value={newProvider.name}
                          onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })}
                          placeholder="如：我的GPT-4"
                        />
                      </div>
                      <div className="form-item">
                        <label>API Key</label>
                        <input
                          type="password"
                          value={newProvider.apiKey}
                          onChange={(e) => setNewProvider({ ...newProvider, apiKey: e.target.value })}
                          placeholder="输入API密钥"
                        />
                      </div>
                      <div className="form-item">
                        <label>模型</label>
                        <select
                          value={newProvider.model}
                          onChange={(e) => setNewProvider({ ...newProvider, model: e.target.value })}
                        >
                          {getModelsForType(newProvider.type || 'openai').map(model => (
                            <option key={model.id} value={model.id}>{model.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button className="btn btn-secondary" onClick={() => setShowAddProvider(false)}>
                        取消
                      </button>
                      <button className="btn btn-primary" onClick={handleAddProvider}>
                        添加
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'export' && (
            <div className="settings-section">
              <h3>默认导出格式</h3>
              <div className="setting-item">
                <label>导出格式</label>
                <select
                  value={localSettings.exportFormat}
                  onChange={(e) => setLocalSettings({ ...localSettings, exportFormat: e.target.value as typeof localSettings.exportFormat })}
                >
                  <option value="docx">Word文档 (.docx)</option>
                  <option value="latex">LaTeX (.tex)</option>
                  <option value="pdf">PDF (.pdf)</option>
                </select>
              </div>

              <h3>LaTeX设置</h3>
              <div className="setting-item">
                <label>文档模板</label>
                <select
                  value={localSettings.latexTemplate}
                  onChange={(e) => setLocalSettings({ ...localSettings, latexTemplate: e.target.value as typeof localSettings.latexTemplate })}
                >
                  <option value="article">Article (文章)</option>
                  <option value="report">Report (报告)</option>
                  <option value="book">Book (书籍)</option>
                  <option value="beamer">Beamer (演示文稿)</option>
                </select>
              </div>

              <div className="settings-actions">
                <button className="btn btn-primary" onClick={handleSaveSettings} disabled={saving}>
                  {saving ? '保存中...' : '保存设置'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
