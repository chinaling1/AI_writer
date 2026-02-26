import React, { useState, useRef, useEffect } from 'react';
import type { TextFormats } from './RichTextEditor';
import './EditorToolbar.css';

interface EditorToolbarProps {
  formats: TextFormats;
  onFormat: (command: string, value?: string) => void;
  onAIAction?: (action: AIAction) => void;
  hasSelection: boolean;
}

export type AIAction = 'polish' | 'translate' | 'summarize' | 'expand' | 'rewrite' | 'explain';

const FONT_SIZES = [
  { label: '初号', value: '7' },
  { label: '小初', value: '6' },
  { label: '一号', value: '5' },
  { label: '小一', value: '4' },
  { label: '二号', value: '3' },
  { label: '小二', value: '2' },
  { label: '三号', value: '1' },
];

const FONT_FAMILIES = [
  { label: '宋体', value: 'SimSun, serif' },
  { label: '黑体', value: 'SimHei, sans-serif' },
  { label: '微软雅黑', value: '"Microsoft YaHei", sans-serif' },
  { label: '楷体', value: 'KaiTi, serif' },
  { label: '仿宋', value: 'FangSong, serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", serif' },
  { label: 'Courier New', value: '"Courier New", monospace' },
];

const LINE_HEIGHTS = [
  { label: '1.0', value: '1.0' },
  { label: '1.15', value: '1.15' },
  { label: '1.5', value: '1.5' },
  { label: '2.0', value: '2.0' },
  { label: '2.5', value: '2.5' },
  { label: '3.0', value: '3.0' },
];

const COLORS = [
  '#000000', '#333333', '#666666', '#999999', '#cccccc', '#ffffff',
  '#ff0000', '#ff6600', '#ffcc00', '#ffff00', '#99cc00', '#339966',
  '#00cccc', '#0099ff', '#0066cc', '#6633cc', '#9933cc', '#cc33cc',
  '#ff3399', '#ff6699', '#ff9999', '#ffcccc', '#663300', '#996633',
];

const EditorToolbar: React.FC<EditorToolbarProps> = ({
  formats,
  onFormat,
  onAIAction,
  hasSelection,
}) => {
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
  const [showFontFamilyMenu, setShowFontFamilyMenu] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showBgColorPicker, setShowBgColorPicker] = useState(false);
  const [showLineHeightMenu, setShowLineHeightMenu] = useState(false);
  const [showAIMenu, setShowAIMenu] = useState(false);

  const colorPickerRef = useRef<HTMLDivElement>(null);
  const bgColorPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setShowColorPicker(false);
      }
      if (bgColorPickerRef.current && !bgColorPickerRef.current.contains(e.target as Node)) {
        setShowBgColorPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFormat = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    onFormat(command, value);
  };

  const FormatButton: React.FC<{
    command: string;
    icon: React.ReactNode;
    title: string;
    active?: boolean;
    value?: string;
  }> = ({ command, icon, title, active, value }) => (
    <button
      className={`toolbar-btn ${active ? 'active' : ''}`}
      onClick={() => handleFormat(command, value)}
      title={title}
    >
      {icon}
    </button>
  );

  return (
    <div className="editor-toolbar">
      <div className="toolbar-group">
        <div className="dropdown">
          <button
            className="toolbar-btn dropdown-trigger"
            onClick={() => setShowFontFamilyMenu(!showFontFamilyMenu)}
          >
            字体 ▾
          </button>
          {showFontFamilyMenu && (
            <div className="dropdown-menu">
              {FONT_FAMILIES.map(font => (
                <button
                  key={font.value}
                  className="dropdown-item"
                  style={{ fontFamily: font.value }}
                  onClick={() => {
                    handleFormat('fontName', font.value);
                    setShowFontFamilyMenu(false);
                  }}
                >
                  {font.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="dropdown">
          <button
            className="toolbar-btn dropdown-trigger"
            onClick={() => setShowFontSizeMenu(!showFontSizeMenu)}
          >
            字号 ▾
          </button>
          {showFontSizeMenu && (
            <div className="dropdown-menu">
              {FONT_SIZES.map(size => (
                <button
                  key={size.value}
                  className="dropdown-item"
                  onClick={() => {
                    handleFormat('fontSize', size.value);
                    setShowFontSizeMenu(false);
                  }}
                >
                  {size.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <FormatButton
          command="bold"
          icon={<strong>B</strong>}
          title="加粗 (Ctrl+B)"
          active={formats.bold}
        />
        <FormatButton
          command="italic"
          icon={<em>I</em>}
          title="斜体 (Ctrl+I)"
          active={formats.italic}
        />
        <FormatButton
          command="underline"
          icon={<u>U</u>}
          title="下划线 (Ctrl+U)"
          active={formats.underline}
        />
        <FormatButton
          command="strikeThrough"
          icon={<s>S</s>}
          title="删除线"
          active={formats.strikeThrough}
        />
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <FormatButton
          command="subscript"
          icon={<span>X<sub>2</sub></span>}
          title="下标"
          active={formats.subscript}
        />
        <FormatButton
          command="superscript"
          icon={<span>X<sup>2</sup></span>}
          title="上标"
          active={formats.superscript}
        />
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <div className="dropdown" ref={colorPickerRef}>
          <button
            className={`toolbar-btn color-btn ${showColorPicker ? 'active' : ''}`}
            onClick={() => setShowColorPicker(!showColorPicker)}
            title="字体颜色"
          >
            <span className="color-icon">A</span>
            <span className="color-bar" style={{ backgroundColor: formats.foreColor }} />
          </button>
          {showColorPicker && (
            <div className="color-picker">
              <div className="color-grid">
                {COLORS.map(color => (
                  <button
                    key={color}
                    className="color-cell"
                    style={{ backgroundColor: color }}
                    onClick={() => {
                      handleFormat('foreColor', color);
                      setShowColorPicker(false);
                    }}
                  />
                ))}
              </div>
              <input
                type="color"
                value={formats.foreColor}
                onChange={(e) => {
                  handleFormat('foreColor', e.target.value);
                  setShowColorPicker(false);
                }}
                className="custom-color"
              />
            </div>
          )}
        </div>

        <div className="dropdown" ref={bgColorPickerRef}>
          <button
            className={`toolbar-btn color-btn ${showBgColorPicker ? 'active' : ''}`}
            onClick={() => setShowBgColorPicker(!showBgColorPicker)}
            title="高亮颜色"
          >
            <span className="color-icon" style={{ backgroundColor: formats.backColor }}>A</span>
            <span className="color-bar" style={{ backgroundColor: formats.backColor }} />
          </button>
          {showBgColorPicker && (
            <div className="color-picker">
              <div className="color-grid">
                {COLORS.map(color => (
                  <button
                    key={color}
                    className="color-cell"
                    style={{ backgroundColor: color }}
                    onClick={() => {
                      handleFormat('hiliteColor', color);
                      setShowBgColorPicker(false);
                    }}
                  />
                ))}
              </div>
              <input
                type="color"
                value={formats.backColor}
                onChange={(e) => {
                  handleFormat('hiliteColor', e.target.value);
                  setShowBgColorPicker(false);
                }}
                className="custom-color"
              />
            </div>
          )}
        </div>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <FormatButton
          command="justifyLeft"
          icon="≡"
          title="左对齐"
          active={formats.alignment === 'left'}
        />
        <FormatButton
          command="justifyCenter"
          icon="≡"
          title="居中对齐"
          active={formats.alignment === 'center'}
        />
        <FormatButton
          command="justifyRight"
          icon="≡"
          title="右对齐"
          active={formats.alignment === 'right'}
        />
        <FormatButton
          command="justifyFull"
          icon="≡"
          title="两端对齐"
          active={formats.alignment === 'justify'}
        />
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <div className="dropdown">
          <button
            className="toolbar-btn dropdown-trigger"
            onClick={() => setShowLineHeightMenu(!showLineHeightMenu)}
          >
            行距 ▾
          </button>
          {showLineHeightMenu && (
            <div className="dropdown-menu">
              {LINE_HEIGHTS.map(lh => (
                <button
                  key={lh.value}
                  className="dropdown-item"
                  onClick={() => {
                    setShowLineHeightMenu(false);
                  }}
                >
                  {lh.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <FormatButton command="insertUnorderedList" icon="• 列表" title="无序列表" />
        <FormatButton command="insertOrderedList" icon="1. 列表" title="有序列表" />
        <FormatButton command="indent" icon="→ 缩进" title="增加缩进" />
        <FormatButton command="outdent" icon="← 减少缩进" title="减少缩进" />
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        <FormatButton command="undo" icon="↩" title="撤销 (Ctrl+Z)" />
        <FormatButton command="redo" icon="↪" title="重做 (Ctrl+Y)" />
      </div>

      <div className="toolbar-spacer" />

      <div className="toolbar-group ai-group">
        <div className="dropdown">
          <button
            className={`toolbar-btn ai-btn ${hasSelection ? 'has-selection' : ''}`}
            onClick={() => setShowAIMenu(!showAIMenu)}
            disabled={!hasSelection && !onAIAction}
          >
            🤖 AI助手 ▾
          </button>
          {showAIMenu && (
            <div className="dropdown-menu ai-menu">
              <button
                className="dropdown-item"
                onClick={() => {
                  onAIAction?.('polish');
                  setShowAIMenu(false);
                }}
                disabled={!hasSelection}
              >
                ✨ 润色文本
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onAIAction?.('translate');
                  setShowAIMenu(false);
                }}
                disabled={!hasSelection}
              >
                🌐 翻译文本
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onAIAction?.('summarize');
                  setShowAIMenu(false);
                }}
                disabled={!hasSelection}
              >
                📝 总结摘要
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onAIAction?.('expand');
                  setShowAIMenu(false);
                }}
                disabled={!hasSelection}
              >
                📖 扩写内容
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onAIAction?.('rewrite');
                  setShowAIMenu(false);
                }}
                disabled={!hasSelection}
              >
                🔄 改写文本
              </button>
              <button
                className="dropdown-item"
                onClick={() => {
                  onAIAction?.('explain');
                  setShowAIMenu(false);
                }}
                disabled={!hasSelection}
              >
                💡 解释说明
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditorToolbar;
