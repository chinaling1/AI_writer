import React, { useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import './RichTextEditor.css';

export interface RichTextEditorRef {
  getContent: () => string;
  setContent: (html: string) => void;
  getSelectedText: () => string;
  insertContent: (html: string) => void;
  focus: () => void;
}

interface RichTextEditorProps {
  initialContent?: string;
  placeholder?: string;
  onChange?: (html: string) => void;
  onSelectionChange?: (formats: TextFormats) => void;
  className?: string;
}

export interface TextFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  subscript: boolean;
  superscript: boolean;
  fontSize: string;
  fontFamily: string;
  foreColor: string;
  backColor: string;
  alignment: 'left' | 'center' | 'right' | 'justify';
  lineHeight: string;
}

const RichTextEditor = forwardRef<RichTextEditorRef, RichTextEditorProps>(
  ({ initialContent = '', placeholder = '开始输入...', onChange, onSelectionChange, className = '' }, ref) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const lastContentRef = useRef<string>('');

    useImperativeHandle(ref, () => ({
      getContent: () => editorRef.current?.innerHTML || '',
      setContent: (html: string) => {
        if (editorRef.current) {
          editorRef.current.innerHTML = html;
          lastContentRef.current = html;
        }
      },
      getSelectedText: () => {
        const selection = window.getSelection();
        return selection?.toString() || '';
      },
      insertContent: (html: string) => {
        editorRef.current?.focus();
        document.execCommand('insertHTML', false, html);
        triggerChange();
      },
      focus: () => editorRef.current?.focus(),
    }));

    useEffect(() => {
      if (editorRef.current && initialContent && !editorRef.current.innerHTML) {
        editorRef.current.innerHTML = initialContent;
        lastContentRef.current = initialContent;
      }
    }, [initialContent]);

    const debouncedOnChange = useRef(
      (() => {
        let timeoutId: NodeJS.Timeout;
        return (content: string) => {
          if (timeoutId) clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
            if (onChange) onChange(content);
          }, 500); // 500ms 防抖
        };
      })()
    ).current;

    const triggerChange = useCallback(() => {
      if (editorRef.current) {
        const newContent = editorRef.current.innerHTML;
        if (newContent !== lastContentRef.current) {
          lastContentRef.current = newContent;
          debouncedOnChange(newContent);
        }
      }
    }, [debouncedOnChange]);

    const handleInput = useCallback(() => {
      triggerChange();
    }, [triggerChange]);

    const handleSelectionChange = useCallback(() => {
      if (!onSelectionChange) return;

      // 使用 requestAnimationFrame 优化性能，避免频繁触发重排
      requestAnimationFrame(() => {
        const formats: TextFormats = {
          bold: document.queryCommandState('bold'),
          italic: document.queryCommandState('italic'),
          underline: document.queryCommandState('underline'),
          strikeThrough: document.queryCommandState('strikeThrough'),
          subscript: document.queryCommandState('subscript'),
          superscript: document.queryCommandState('superscript'),
          fontSize: document.queryCommandValue('fontSize') || '3',
          fontFamily: document.queryCommandValue('fontName') || 'Arial',
          foreColor: document.queryCommandValue('foreColor') || '#000000',
          backColor: document.queryCommandValue('backColor') || '#ffffff',
          alignment: (document.queryCommandValue('justifyLeft') === 'true' ? 'left' :
                     document.queryCommandValue('justifyCenter') === 'true' ? 'center' :
                     document.queryCommandValue('justifyRight') === 'true' ? 'right' :
                     document.queryCommandValue('justifyFull') === 'true' ? 'justify' : 'left') as 'left' | 'center' | 'right' | 'justify',
          lineHeight: '1.5',
        };

        onSelectionChange(formats);
      });
    }, [onSelectionChange]);

    useEffect(() => {
      document.addEventListener('selectionchange', handleSelectionChange);
      return () => {
        document.removeEventListener('selectionchange', handleSelectionChange);
      };
    }, [handleSelectionChange]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        document.execCommand('insertHTML', false, '&nbsp;&nbsp;&nbsp;&nbsp;');
        triggerChange();
      }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
      e.preventDefault();
      const text = e.clipboardData.getData('text/plain');
      document.execCommand('insertText', false, text);
      triggerChange();
    };

    return (
      <div className={`rich-text-editor-wrapper ${className}`}>
        <div
          ref={editorRef}
          className="rich-text-editor"
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          data-placeholder={placeholder}
        />
      </div>
    );
  }
);

RichTextEditor.displayName = 'RichTextEditor';

export default RichTextEditor;
