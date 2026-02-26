import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import RichTextEditor, { TextFormats, RichTextEditorRef } from '../components/RichTextEditor';
import EditorToolbar, { AIAction } from '../components/EditorToolbar';
import AIAssistantPanel from '../components/AIAssistantPanel';
import { useAIAssistant } from '../hooks/useAIAssistant';
import { api } from '../store/AppContext';
import type { DocumentContent } from '@shared/types';
import './EditorPage.css';

const DEFAULT_FORMATS: TextFormats = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  subscript: false,
  superscript: false,
  fontSize: '3',
  fontFamily: 'SimSun, serif',
  foreColor: '#000000',
  backColor: '#ffffff',
  alignment: 'left',
  lineHeight: '1.5',
};

function extractHtmlFromContent(docContent: DocumentContent | string): string {
  if (typeof docContent === 'string') {
    return docContent;
  }
  return docContent.sections?.map(s => s.content).join('\n') || '';
}

interface EditorPageProps {
  documentId?: string | null;
}

const EditorPage: React.FC<EditorPageProps> = ({ documentId: propDocumentId }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  // 优先使用 prop 传入的 ID，其次是 URL 参数中的 ID
  const effectiveId = propDocumentId !== undefined ? propDocumentId : id;
  
  const [documentId, setDocumentId] = useState<string | null>(effectiveId || null);
  const [title, setTitle] = useState('未命名文档');
  const [content, setContent] = useState('');
  const [formats, setFormats] = useState<TextFormats>(DEFAULT_FORMATS);
  const [isAIPanelOpen, setIsAIPanelOpen] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [exportFormat, setExportFormat] = useState<'docx' | 'latex' | 'markdown'>('docx');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const editorRef = useRef<RichTextEditorRef>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const latestContentRef = useRef(content);
  const latestTitleRef = useRef(title);
  
  // 更新 refs
  useEffect(() => {
    latestContentRef.current = content;
  }, [content]);

  useEffect(() => {
    latestTitleRef.current = title;
  }, [title]);

  const { processText } = useAIAssistant({});

  const autoSave = useCallback(async () => {
    // 从 refs 获取最新值，避免闭包陷阱和频繁重建
    const currentTitle = latestTitleRef.current;
    const currentContent = latestContentRef.current;
    
    if (!documentId && !currentTitle && !currentContent) return;
    
    // 优先从 editorRef 获取内容，如果编辑器未挂载则使用 state 中的内容
    const htmlContent = editorRef.current?.getContent() || currentContent;
    if (!htmlContent.trim()) return;

    try {
      if (api.document.save) {
        const savedDoc = await api.document.save({
          id: documentId || undefined,
          title: currentTitle,
          content: { sections: [{ id: 'main', type: 'paragraph', content: htmlContent }], metadata: {} },
        });
        
        if (savedDoc && savedDoc.id && !documentId) {
          setDocumentId(savedDoc.id);
          navigate(`/editor/${savedDoc.id}`, { replace: true });
        }
        setLastSaved(new Date());
      }
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }, [documentId, navigate]); // 移除了 content 和 title 依赖

  useEffect(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    
    // 设置定时器，但不需要频繁重置，因为 autoSave 已经稳定了
    // 注意：这里我们希望在内容变化后重置计时器（防抖效果），
    // 或者我们希望固定间隔保存？通常是内容变化后 N 秒保存。
    // 如果 content 变化导致此 effect 运行，那么计时器会被重置。
    // 这符合 "停止输入后 30 秒保存" 的逻辑。
    // 如果我们想要 "每 30 秒保存一次无论是否在输入"，则不应依赖 content。
    // 这里保留防抖逻辑，但由于 content 更新已经防抖（500ms），
    // 所以这里的 effect 触发频率已经降低了。
    
    autoSaveTimerRef.current = setTimeout(() => {
      autoSave();
    }, 30000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [content, title, autoSave]);

  useEffect(() => {
    if (effectiveId && effectiveId !== documentId) {
      setDocumentId(effectiveId);
      loadDocument(effectiveId);
    } else if (!effectiveId && documentId) {
      setDocumentId(null);
      setTitle('未命名文档');
      setContent('');
      editorRef.current?.setContent('');
      setLastSaved(null);
    }
  }, [effectiveId]); // 监听 effectiveId 而不是 id

  const loadDocument = async (docId: string) => {
    try {
      if (api.document.load) {
        const doc = await api.document.load(docId);
        if (doc) {
          setTitle(doc.title);
          const htmlContent = extractHtmlFromContent(doc.content);
          setContent(htmlContent);
          editorRef.current?.setContent(htmlContent);
        }
      }
    } catch (error) {
      console.error('Failed to load document:', error);
    }
  };

  const handleContentChange = useCallback((newContent: string) => {
    setContent(newContent);
  }, []);

  const handleSelectionChange = useCallback((newFormats: TextFormats) => {
    setFormats(newFormats);
    const selection = window.getSelection();
    setSelectedText(selection?.toString() || '');
  }, []);

  const handleFormat = useCallback((command: string, _value?: string) => {
    setFormats(prev => {
      const newFormats = { ...prev };
      switch (command) {
        case 'bold':
          newFormats.bold = !prev.bold;
          break;
        case 'italic':
          newFormats.italic = !prev.italic;
          break;
        case 'underline':
          newFormats.underline = !prev.underline;
          break;
        case 'strikeThrough':
          newFormats.strikeThrough = !prev.strikeThrough;
          break;
        case 'justifyLeft':
          newFormats.alignment = 'left';
          break;
        case 'justifyCenter':
          newFormats.alignment = 'center';
          break;
        case 'justifyRight':
          newFormats.alignment = 'right';
          break;
        case 'justifyFull':
          newFormats.alignment = 'justify';
          break;
      }
      return newFormats;
    });
  }, []);

  const handleAIAction = useCallback(async (_action: AIAction) => {
    const text = editorRef.current?.getSelectedText() || selectedText;
    if (!text) {
      setIsAIPanelOpen(true);
      return;
    }

    setIsAIPanelOpen(true);
    setSelectedText(text);
  }, [selectedText]);

  const handleAIProcess = useCallback(async (action: AIAction, text: string): Promise<string> => {
    return processText(action, text);
  }, [processText]);

  const handleInsertText = useCallback((text: string) => {
    editorRef.current?.insertContent(text);
  }, []);

  const handleReplaceText = useCallback((text: string) => {
    document.execCommand('insertText', false, text);
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const htmlContent = editorRef.current?.getContent() || content;

      if (api.document.save) {
        const savedDoc = await api.document.save({
          id: documentId || undefined,
          title,
          content: { sections: [{ id: 'main', type: 'paragraph', content: htmlContent }], metadata: {} },
        });
        
        if (savedDoc && savedDoc.id && !documentId) {
          setDocumentId(savedDoc.id);
          navigate(`/editor/${savedDoc.id}`, { replace: true });
        }
      } else {
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      setLastSaved(new Date());
    } catch (error) {
      console.error('Failed to save document:', error);
      alert('保存失败，请重试。');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const htmlContent = editorRef.current?.getContent() || content;

      if (api.document.exportDocx) {
        await api.document.exportDocx({
          title,
          content: { sections: [{ id: 'main', type: 'paragraph', content: htmlContent }], metadata: {} },
        });
      } else {
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title}.html`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to export document:', error);
      alert('导出失败，请重试。');
    }
  };

  const handleImport = async () => {
    try {
      if (api.document.import) {
        const result = await api.document.import();
        if (result) {
          setTitle(result.title);
          const htmlContent = extractHtmlFromContent(result.content);
          setContent(htmlContent);
          editorRef.current?.setContent(htmlContent);
          if (result.id) {
            setDocumentId(result.id);
            navigate(`/editor/${result.id}`, { replace: true });
          }
        }
      } else {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.txt,.md,.html';
        input.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (file) {
            const text = await file.text();
            setTitle(file.name.replace(/\.[^/.]+$/, ''));
            setContent(text);
            editorRef.current?.setContent(text);
          }
        };
        input.click();
      }
    } catch (error) {
      console.error('Failed to import document:', error);
    }
  };

  const handleNewDocument = () => {
    setDocumentId(null);
    setTitle('未命名文档');
    setContent('');
    editorRef.current?.setContent('');
    setLastSaved(null);
    navigate('/editor', { replace: true });
  };

  return (
    <div className="editor-page">
      <div className="editor-header">
        <div className="header-left">
          <button className="btn btn-ghost" onClick={handleNewDocument} title="新建文档">
            📄 新建
          </button>
          <button className="btn btn-ghost" onClick={handleImport} title="导入文档">
            📥 导入
          </button>
          <div className="title-wrapper">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="title-input"
              placeholder="文档标题"
            />
          </div>
        </div>
        <div className="header-right">
          {lastSaved && (
            <span className="save-status">
              上次保存: {lastSaved.toLocaleTimeString()}
            </span>
          )}
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as 'docx' | 'latex' | 'markdown')}
            className="export-select"
          >
            <option value="docx">Word (.docx)</option>
            <option value="latex">LaTeX (.tex)</option>
            <option value="markdown">Markdown (.md)</option>
          </select>
          <button
            className="btn btn-secondary"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? '💾 保存中...' : '💾 保存'}
          </button>
          <button className="btn btn-primary" onClick={handleExport}>
            📤 导出
          </button>
        </div>
      </div>

      <EditorToolbar
        formats={formats}
        onFormat={handleFormat}
        onAIAction={handleAIAction}
        hasSelection={selectedText.length > 0}
      />

      <div className="editor-main">
        <div className="editor-content-wrapper">
          <RichTextEditor
            ref={editorRef}
            initialContent={content}
            onChange={handleContentChange}
            onSelectionChange={handleSelectionChange}
            placeholder="开始编写您的文档..."
          />
        </div>

        <AIAssistantPanel
          isOpen={isAIPanelOpen}
          onClose={() => setIsAIPanelOpen(false)}
          selectedText={selectedText}
          onAIAction={handleAIProcess}
          onInsertText={handleInsertText}
          onReplaceText={handleReplaceText}
        />
      </div>

      <div className="editor-footer">
        <div className="footer-left">
          <span className="word-count">
            字数: {content.replace(/<[^>]*>/g, '').length}
          </span>
        </div>
        <div className="footer-right">
          <button
            className={`ai-toggle-btn ${isAIPanelOpen ? 'active' : ''}`}
            onClick={() => setIsAIPanelOpen(!isAIPanelOpen)}
          >
            🤖 AI助手
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditorPage;
