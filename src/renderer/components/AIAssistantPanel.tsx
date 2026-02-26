import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { AIAction } from './EditorToolbar';
import type { FileAttachment } from '@shared/types';
import { v4 as uuidv4 } from 'uuid';
import './AIAssistantPanel.css';

export interface AIAssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedText?: string;
  onAIAction: (action: AIAction, text: string, attachments?: FileAttachment[]) => Promise<string>;
  onInsertText: (text: string) => void;
  onReplaceText: (text: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  action?: AIAction;
  attachments?: FileAttachment[];
}

const ACTION_LABELS: Record<AIAction, string> = {
  polish: '润色',
  translate: '翻译',
  summarize: '总结',
  expand: '扩写',
  rewrite: '改写',
  explain: '解释',
};

const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({
  isOpen,
  onClose,
  selectedText,
  onAIAction,
  onInsertText,
  onReplaceText,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentResult, setCurrentResult] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedText && selectedText.length > 0) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'user',
        content: `已选择文本：\n"${selectedText.length > 100 ? selectedText.slice(0, 100) + '...' : selectedText}"`,
        timestamp: Date.now(),
      }]);
    }
  }, [selectedText]);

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
    e.target.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const handleAction = useCallback(async (action: AIAction) => {
    if (!selectedText || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: `${ACTION_LABELS[action]}选中的文本`,
      timestamp: Date.now(),
      action,
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const result = await onAIAction(action, selectedText, attachments);
      setCurrentResult(result);

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result,
        timestamp: Date.now(),
      };

      setMessages(prev => [...prev, assistantMessage]);
      setAttachments([]);
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '处理失败，请重试。',
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedText, isLoading, onAIAction, attachments]);

  const handleSend = async () => {
    if ((!input.trim() && attachments.length === 0) || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input || '请处理上传的文件',
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const textToSend = input || (attachments.length > 0 ? attachments.map(a => `文件: ${a.name}\n内容:\n${a.content}`).join('\n\n') : '');

    try {
      const result = await onAIAction('polish', textToSend, attachments);
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      setAttachments([]);
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '处理失败，请重试。',
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInsert = (text: string) => {
    onInsertText(text);
    setCurrentResult(null);
  };

  const handleReplace = (text: string) => {
    onReplaceText(text);
    setCurrentResult(null);
  };

  const clearChat = () => {
    setMessages([]);
    setCurrentResult(null);
    setAttachments([]);
  };

  if (!isOpen) return null;

  return (
    <div className="ai-assistant-panel">
      <div className="panel-header">
        <h3>🤖 AI助手</h3>
        <div className="header-actions">
          <button className="btn-icon" onClick={clearChat} title="清空对话">
            🗑️
          </button>
          <button className="btn-icon" onClick={onClose} title="关闭">
            ✕
          </button>
        </div>
      </div>

      {selectedText && (
        <div className="quick-actions">
          <span className="quick-label">快速操作：</span>
          {(['polish', 'translate', 'summarize', 'expand', 'rewrite', 'explain'] as AIAction[]).map(action => (
            <button
              key={action}
              className="quick-action-btn"
              onClick={() => handleAction(action)}
              disabled={isLoading}
            >
              {ACTION_LABELS[action]}
            </button>
          ))}
        </div>
      )}

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💬</div>
            <p>选择文本后可使用AI功能</p>
            <p>或直接输入问题与AI对话</p>
            <p className="hint">📎 可上传文件让AI分析</p>
          </div>
        ) : (
          messages.map(message => (
            <div key={message.id} className={`message ${message.role}`}>
              <div className="message-avatar">
                {message.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className="message-body">
                {message.action && (
                  <span className="action-badge">{ACTION_LABELS[message.action]}</span>
                )}
                {message.attachments && message.attachments.length > 0 && (
                  <div className="message-attachments">
                    {message.attachments.map(att => (
                      <span key={att.id} className="attachment-tag">
                        📎 {att.name}
                      </span>
                    ))}
                  </div>
                )}
                <div className="message-content">{message.content}</div>
                {message.role === 'assistant' && (
                  <div className="message-actions">
                    <button onClick={() => handleInsert(message.content)}>
                      📥 插入
                    </button>
                    <button onClick={() => handleReplace(message.content)}>
                      🔄 替换
                    </button>
                    <button onClick={() => navigator.clipboard.writeText(message.content)}>
                      📋 复制
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="message assistant">
            <div className="message-avatar">🤖</div>
            <div className="message-body">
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

      {attachments.length > 0 && (
        <div className="attachments-bar">
          {attachments.map(att => (
            <span key={att.id} className="attachment-chip">
              📎 {att.name}
              <button onClick={() => removeAttachment(att.id)}>×</button>
            </span>
          ))}
        </div>
      )}

      <div className="input-container">
        <button
          className="attach-btn"
          onClick={() => fileInputRef.current?.click()}
          title="上传文件"
          disabled={isLoading}
        >
          📎
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".txt,.md,.docx,.pdf,.json,.csv"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入问题或指令..."
          rows={2}
          disabled={isLoading}
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={(!input.trim() && attachments.length === 0) || isLoading}
        >
          发送
        </button>
      </div>

      {currentResult && (
        <div className="result-preview">
          <div className="result-header">
            <span>处理结果</span>
            <button onClick={() => setCurrentResult(null)}>✕</button>
          </div>
          <div className="result-content">{currentResult}</div>
          <div className="result-actions">
            <button onClick={() => handleInsert(currentResult)}>插入到文档</button>
            <button onClick={() => handleReplace(currentResult)}>替换选中内容</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIAssistantPanel;
