import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Message, FileAttachment, AIProvider, ChatSession } from '@shared/types';
import { v4 as uuidv4 } from 'uuid';
import { api } from '../store/AppContext';
import './ChatPage.css';

const ChatPage: React.FC = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [savedSessions, setSavedSessions] = useState<ChatSession[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  useEffect(() => {
    loadProviders();
    loadSavedSessions();
  }, []);

  const loadSavedSessions = async () => {
    try {
      const sessions = await api.chat.getAll();
      setSavedSessions(sessions.sort((a, b) => b.updatedAt - a.updatedAt));
    } catch (error) {
      console.error('Failed to load saved sessions:', error);
    }
  };

  const saveCurrentSession = useCallback(async (msgs: Message[], providerId: string) => {
    if (msgs.length === 0) return;
    
    try {
      const title = msgs[0].content.slice(0, 50) + (msgs[0].content.length > 50 ? '...' : '');
      const saved = await api.chat.save({
        id: currentSessionId || undefined,
        title,
        messages: msgs,
        providerId,
      });
      if (!currentSessionId) {
        setCurrentSessionId(saved.id);
      }
      loadSavedSessions();
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  }, [currentSessionId]);

  const loadSession = async (session: ChatSession) => {
    setMessages(session.messages);
    setCurrentSessionId(session.id);
    setSelectedProvider(session.providerId);
    setShowHistory(false);
  };

  const deleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.chat.delete(id);
      setSavedSessions(prev => prev.filter(s => s.id !== id));
      if (currentSessionId === id) {
        handleClearChat();
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const startNewChat = () => {
    handleClearChat();
    setCurrentSessionId(null);
  };

  const loadProviders = async () => {
    try {
      const result = await api.ai.getProviders();
      setProviders(result.filter((p: AIProvider) => p.enabled));
      if (result.length > 0) {
        setSelectedProvider(result[0].id);
      }
    } catch (error) {
      console.error('Failed to load providers:', error);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: input,
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setAttachments([]);
    setIsLoading(true);
    setStreamingContent('');

    abortControllerRef.current = new AbortController();
    let accumulatedContent = '';

    try {
      if (api.ai.streamMessage) {
        await api.ai.streamMessage({
          providerId: selectedProvider,
          messages: newMessages.map(m => ({
            role: m.role,
            content: m.content,
          })),
        }, (chunk: string) => {
          accumulatedContent += chunk;
          setStreamingContent(accumulatedContent);
        });

        const assistantMessage: Message = {
          id: uuidv4(),
          role: 'assistant',
          content: accumulatedContent || '响应完成',
          timestamp: Date.now(),
        };
        const finalMessages = [...newMessages, assistantMessage];
        setMessages(finalMessages);
        saveCurrentSession(finalMessages, selectedProvider);
      } else {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const mockResponse = generateMockResponse(input);
        for (let i = 0; i < mockResponse.length; i++) {
          setStreamingContent(mockResponse.slice(0, i + 1));
          await new Promise(resolve => setTimeout(resolve, 20));
        }

        const assistantMessage: Message = {
          id: uuidv4(),
          role: 'assistant',
          content: mockResponse,
          timestamp: Date.now(),
        };
        const finalMessages = [...newMessages, assistantMessage];
        setMessages(finalMessages);
        saveCurrentSession(finalMessages, selectedProvider);
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Failed to send message:', error);
        const errorMessage: Message = {
          id: uuidv4(),
          role: 'assistant',
          content: '抱歉，发生了错误。请检查您的AI服务配置。',
          timestamp: Date.now(),
        };
        const finalMessages = [...newMessages, errorMessage];
        setMessages(finalMessages);
        saveCurrentSession(finalMessages, selectedProvider);
      }
    } finally {
      setIsLoading(false);
      setStreamingContent('');
      abortControllerRef.current = null;
    }
  };

  const generateMockResponse = (userInput: string): string => {
    const responses = [
      `您的问题是："${userInput}"\n\n这是一个模拟响应。在Electron环境中配置AI服务后，您将获得真实的AI回复。\n\n### 功能特点\n\n- **流式响应**：实时显示AI生成的内容\n- **Markdown支持**：支持标题、列表、代码块等格式\n- **多AI服务**：支持OpenAI、智谱AI、文心一言等多个AI服务\n\n### 代码示例\n\n\`\`\`javascript\nconst message = "Hello, AI!";\nconsole.log(message);\n\`\`\`\n\n> 提示：您可以在设置页面添加AI服务提供商。`,
      `关于"${userInput}"的问题，我来为您解答：\n\n## 分析\n\n这是一个很好的问题。让我从几个方面来分析：\n\n1. **第一点**：这是第一个分析要点\n2. **第二点**：这是第二个分析要点\n3. **第三点**：这是第三个分析要点\n\n## 建议\n\n基于以上分析，我建议您可以：\n\n- 仔细阅读相关文档\n- 尝试实际操作\n- 如有疑问随时询问\n\n希望这个回答对您有帮助！`,
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (api.ai.stopStream) {
      api.ai.stopStream();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      try {
        const content = await file.text();
        const attachment: FileAttachment = {
          id: uuidv4(),
          name: file.name,
          type: file.type,
          content,
          size: file.size,
        };
        setAttachments(prev => [...prev, attachment]);
      } catch (error) {
        console.error('Failed to read file:', error);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleGenerateDocument = () => {
    if (messages.length === 0) return;

    const content = messages.map(m => {
      if (m.role === 'user') {
        return `## 用户\n\n${m.content}\n`;
      } else {
        return `## AI助手\n\n${m.content}\n`;
      }
    }).join('\n---\n\n');

    navigate('/editor', { state: { content, title: 'AI对话记录' } });
  };

  const handleClearChat = () => {
    setMessages([]);
    setInput('');
    setAttachments([]);
    setCurrentSessionId(null);
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return `今天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (days === 1) {
      return `昨天 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return date.toLocaleDateString('zh-CN');
    }
  };

  const renderMarkdown = (content: string) => {
    let html = content
      .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      .replace(/^> (.*$)/gm, '<blockquote>$1</blockquote>')
      .replace(/^- (.*$)/gm, '<li>$1</li>')
      .replace(/^\d+\. (.*$)/gm, '<li>$1</li>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');

    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    return html;
  };

  return (
    <div className="chat-page">
      {showHistory && (
        <div className="history-sidebar">
          <div className="history-header">
            <h3>历史对话</h3>
            <button className="btn-icon" onClick={() => setShowHistory(false)}>✕</button>
          </div>
          <div className="history-list">
            {savedSessions.length === 0 ? (
              <div className="history-empty">暂无历史对话</div>
            ) : (
              savedSessions.map(session => (
                <div 
                  key={session.id} 
                  className={`history-item ${currentSessionId === session.id ? 'active' : ''}`}
                  onClick={() => loadSession(session)}
                >
                  <div className="history-item-title">{session.title}</div>
                  <div className="history-item-meta">
                    <span>{formatDate(session.updatedAt)}</span>
                    <span>{session.messages.length}条消息</span>
                  </div>
                  <button 
                    className="history-item-delete"
                    onClick={(e) => deleteSession(session.id, e)}
                    title="删除"
                  >
                    🗑️
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      <div className="chat-container">
        <div className="chat-header">
          <div className="header-left">
            <button 
              className="btn btn-ghost" 
              onClick={() => setShowHistory(!showHistory)}
              title="历史对话"
            >
              📚 历史
            </button>
            <button 
              className="btn btn-ghost" 
              onClick={startNewChat}
              title="新对话"
            >
              ➕ 新对话
            </button>
            <select
              className="provider-select"
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              disabled={isLoading}
            >
              {providers.length === 0 ? (
                <option value="">请先在设置中添加AI服务</option>
              ) : (
                providers.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))
              )}
            </select>
          </div>
          <div className="header-right">
            {messages.length > 0 && (
              <>
                <button className="btn btn-secondary" onClick={handleClearChat}>
                  🗑️ 清空
                </button>
                <button className="btn btn-primary" onClick={handleGenerateDocument}>
                  📄 生成文档
                </button>
              </>
            )}
          </div>
        </div>

        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💬</div>
              <h2>开始对话</h2>
              <p>输入您的问题，AI将为您提供帮助</p>
              <div className="quick-actions">
                <button className="quick-action" onClick={() => setInput('帮我写一篇关于人工智能的文章')}>
                  ✍️ 写一篇文章
                </button>
                <button className="quick-action" onClick={() => setInput('帮我总结以下内容：')}>
                  📝 总结内容
                </button>
                <button className="quick-action" onClick={() => setInput('帮我翻译以下文本：')}>
                  🌐 翻译文本
                </button>
                <button className="quick-action" onClick={() => setInput('请解释一下什么是机器学习')}>
                  💡 解释概念
                </button>
              </div>
            </div>
          ) : (
            messages.map(message => (
              <div key={message.id} className={`message ${message.role}`}>
                <div className="message-avatar">
                  {message.role === 'user' ? '👤' : '🤖'}
                </div>
                <div className="message-content">
                  {message.attachments && message.attachments.length > 0 && (
                    <div className="attachments">
                      {message.attachments.map(att => (
                        <span key={att.id} className="attachment-badge">
                          📎 {att.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <div
                    className="message-text"
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
                  />
                  <div className="message-footer">
                    <span className="message-time">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </span>
                    {message.role === 'assistant' && (
                      <div className="message-actions">
                        <button onClick={() => navigator.clipboard.writeText(message.content)}>
                          📋 复制
                        </button>
                        <button onClick={() => navigate('/editor', { state: { content: message.content } })}>
                          📝 编辑
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          {isLoading && streamingContent && (
            <div className="message assistant">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div
                  className="message-text streaming"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(streamingContent) }}
                />
              </div>
            </div>
          )}
          {isLoading && !streamingContent && (
            <div className="message assistant">
              <div className="message-avatar">🤖</div>
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          {attachments.length > 0 && (
            <div className="attachment-list">
              {attachments.map(att => (
                <span key={att.id} className="attachment-badge">
                  📎 {att.name}
                  <button onClick={() => setAttachments(prev => prev.filter(a => a.id !== att.id))}>×</button>
                </span>
              ))}
            </div>
          )}
          <div className="input-row">
            <button
              className="btn btn-ghost attach-btn"
              onClick={() => fileInputRef.current?.click()}
              title="上传文件"
            >
              📎
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.docx,.pdf"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入消息... (Shift+Enter换行)"
              rows={1}
              className="message-input"
            />
            {isLoading ? (
              <button className="btn btn-secondary stop-btn" onClick={handleStop}>
                ⏹️ 停止
              </button>
            ) : (
              <button
                className="btn btn-primary send-btn"
                onClick={handleSend}
                disabled={!input.trim()}
              >
                发送
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
