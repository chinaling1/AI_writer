import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Packer,
} from 'docx';
import fs from 'fs/promises';
import path from 'path';
import type { DocumentContent, DocumentSection, ExportOptions } from '../../shared/types';
import { v4 as uuidv4 } from 'uuid';
import Store from 'electron-store';
import mammoth from 'mammoth';

interface StoredDocument {
  id: string;
  title: string;
  content: DocumentContent;
  createdAt: number;
  updatedAt: number;
  format: 'docx' | 'latex' | 'markdown';
}

interface StoredData {
  documents: StoredDocument[];
}

const store = new Store<StoredData>();

export class DocumentService {
  private documents: StoredDocument[] = [];
  private saveTimeout: NodeJS.Timeout | null = null;

  constructor() {
    this.documents = store.get('documents') || [];
  }

  createDocument(data: { title: string; content?: DocumentContent }): StoredDocument {
    const doc: StoredDocument = {
      id: uuidv4(),
      title: data.title,
      content: data.content || { sections: [], metadata: {} },
      createdAt: Date.now(),
      updatedAt: Date.now(),
      format: 'docx',
    };
    this.documents.push(doc);
    this.persistDocuments();
    return doc;
  }

  loadDocument(id: string): StoredDocument | null {
    // 确保从最新的内存缓存中读取
    return this.documents.find(d => d.id === id) || null;
  }

  saveDocument(data: StoredDocument): StoredDocument {
    const index = this.documents.findIndex(d => d.id === data.id);
    
    if (index >= 0) {
      this.documents[index] = { ...data, updatedAt: Date.now() };
    } else {
      this.documents.push({ ...data, updatedAt: Date.now() });
    }
    
    // 使用防抖保存，避免频繁写入磁盘阻塞主进程
    this.debouncedSave();
    
    return this.documents.find(d => d.id === data.id) as StoredDocument;
  }

  private debouncedSave() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => {
      this.persistDocuments();
      this.saveTimeout = null;
    }, 2000); // 2秒防抖
  }

  private persistDocuments() {
    try {
      store.set('documents', this.documents);
    } catch (error) {
      console.error('Failed to persist documents:', error);
    }
  }

  async exportToDocx(data: { content: DocumentContent; options?: ExportOptions }): Promise<Buffer> {
    const doc = this.buildDocx(data.content);
    return Packer.toBuffer(doc);
  }

  private buildDocx(content: DocumentContent): Document {
    const children: Paragraph[] = [];

    for (const section of content.sections) {
      children.push(...this.sectionToDocx(section));
    }

    return new Document({
      sections: [{
        properties: {},
        children,
      }],
    });
  }

  private sectionToDocx(section: DocumentSection): Paragraph[] {
    const paragraphs: Paragraph[] = [];

    switch (section.type) {
      case 'heading':
        paragraphs.push(new Paragraph({
          text: section.content,
          heading: this.getHeadingLevel(section.level || 1),
          alignment: this.getAlignment(section.style?.alignment),
        }));
        break;

      case 'paragraph':
        paragraphs.push(new Paragraph({
          children: [this.createTextRun(section)],
          alignment: this.getAlignment(section.style?.alignment),
        }));
        break;

      case 'list': {
        const items = section.content.split('\n').filter(Boolean);
        for (const item of items) {
          paragraphs.push(new Paragraph({
            text: `• ${item}`,
            indent: { left: 720 },
          }));
        }
        break;
      }

      case 'code':
        paragraphs.push(new Paragraph({
          children: [new TextRun({
            text: section.content,
            font: 'Consolas',
            size: 20,
          })],
          shading: { fill: 'F5F5F5' },
        }));
        break;

      case 'equation':
        paragraphs.push(new Paragraph({
          text: section.content,
          alignment: AlignmentType.CENTER,
        }));
        break;

      default:
        paragraphs.push(new Paragraph({ text: section.content }));
    }

    if (section.children) {
      for (const child of section.children) {
        paragraphs.push(...this.sectionToDocx(child));
      }
    }

    return paragraphs;
  }

  private createTextRun(section: DocumentSection): TextRun {
    return new TextRun({
      text: section.content,
      bold: section.style?.bold,
      italics: section.style?.italic,
      underline: section.style?.underline ? {} : undefined,
      size: section.style?.fontSize ? section.style.fontSize * 2 : 24,
      font: section.style?.fontFamily,
      color: section.style?.color,
    });
  }

  private getHeadingLevel(level: number): typeof HeadingLevel[keyof typeof HeadingLevel] {
    switch (level) {
      case 1: return HeadingLevel.HEADING_1;
      case 2: return HeadingLevel.HEADING_2;
      case 3: return HeadingLevel.HEADING_3;
      case 4: return HeadingLevel.HEADING_4;
      case 5: return HeadingLevel.HEADING_5;
      default: return HeadingLevel.HEADING_6;
    }
  }

  private getAlignment(alignment?: string): typeof AlignmentType[keyof typeof AlignmentType] {
    switch (alignment) {
      case 'center': return AlignmentType.CENTER;
      case 'right': return AlignmentType.RIGHT;
      case 'justify': return AlignmentType.JUSTIFIED;
      default: return AlignmentType.LEFT;
    }
  }

  async exportToLatex(data: { content: DocumentContent; options?: ExportOptions & { latexTemplate?: string } }): Promise<string> {
    const template = data.options?.latexTemplate || 'article';
    return this.buildLatex(data.content, template);
  }

  private buildLatex(content: DocumentContent, template: string): string {
    const lines: string[] = [];
    
    lines.push('\\documentclass{' + template + '}');
    lines.push('\\usepackage{ctex}');
    lines.push('\\usepackage{amsmath}');
    lines.push('\\usepackage{graphicx}');
    lines.push('\\usepackage{hyperref}');
    lines.push('');
    
    if (content.metadata.title) {
      lines.push(`\\title{${this.escapeLatex(content.metadata.title)}}`);
    }
    if (content.metadata.author) {
      lines.push(`\\author{${this.escapeLatex(content.metadata.author)}}`);
    }
    lines.push('');
    lines.push('\\begin{document}');
    lines.push('\\maketitle');
    lines.push('');

    for (const section of content.sections) {
      lines.push(...this.sectionToLatex(section));
    }

    lines.push('\\end{document}');
    return lines.join('\n');
  }

  private sectionToLatex(section: DocumentSection): string[] {
    const lines: string[] = [];

    switch (section.type) {
      case 'heading': {
        const cmd = section.level === 1 ? 'section' : 
                   section.level === 2 ? 'subsection' : 
                   section.level === 3 ? 'subsubsection' : 'paragraph';
        lines.push(`\\${cmd}{${this.escapeLatex(section.content)}}`);
        lines.push('');
        break;
      }

      case 'paragraph':
        lines.push(this.escapeLatex(section.content));
        lines.push('');
        break;

      case 'list': {
        lines.push('\\begin{itemize}');
        const items = section.content.split('\n').filter(Boolean);
        for (const item of items) {
          lines.push(`  \\item ${this.escapeLatex(item)}`);
        }
        lines.push('\\end{itemize}');
        lines.push('');
        break;
      }

      case 'code':
        lines.push('\\begin{verbatim}');
        lines.push(section.content);
        lines.push('\\end{verbatim}');
        lines.push('');
        break;

      case 'equation':
        lines.push('\\begin{equation}');
        lines.push(section.content);
        lines.push('\\end{equation}');
        lines.push('');
        break;

      case 'figure':
        lines.push('\\begin{figure}[h]');
        lines.push('  \\centering');
        lines.push(`  \\includegraphics[width=0.8\\textwidth]{${section.content}}`);
        lines.push('  \\caption{Figure}');
        lines.push('\\end{figure}');
        lines.push('');
        break;
    }

    if (section.children) {
      for (const child of section.children) {
        lines.push(...this.sectionToLatex(child));
      }
    }

    return lines;
  }

  private escapeLatex(text: string): string {
    return text
      .replace(/\\/g, '\\textbackslash{}')
      .replace(/&/g, '\\&')
      .replace(/%/g, '\\%')
      .replace(/\$/g, '\\$')
      .replace(/#/g, '\\#')
      .replace(/_/g, '\\_')
      .replace(/{/g, '\\{')
      .replace(/}/g, '\\}')
      .replace(/~/g, '\\textasciitilde{}')
      .replace(/\^/g, '\\textasciicircum{}');
  }

  async importDocument(filePath: string): Promise<StoredDocument> {
    const ext = path.extname(filePath).toLowerCase();
    let content: DocumentContent = { sections: [], metadata: {} };
    let title = path.basename(filePath, ext);

    switch (ext) {
      case '.docx': {
        const docxContent = await this.importDocx(filePath);
        content = docxContent.content;
        title = docxContent.title || title;
        break;
      }
      case '.md':
      case '.txt': {
        const textContent = await fs.readFile(filePath, 'utf-8');
        content = this.parseMarkdownToContent(textContent);
        break;
      }
      case '.tex': {
        const texContent = await fs.readFile(filePath, 'utf-8');
        content = this.parseLatexToContent(texContent);
        break;
      }
      default:
        throw new Error('不支持的文件格式');
    }

    return this.createDocument({ title, content });
  }

  private async importDocx(filePath: string): Promise<{ content: DocumentContent; title?: string }> {
    const buffer = await fs.readFile(filePath);
    const result = await mammoth.convertToHtml({ buffer });
    
    const content: DocumentContent = {
      sections: this.parseHtmlToSections(result.value),
      metadata: {},
    };

    return { content };
  }

  private parseHtmlToSections(html: string): DocumentSection[] {
    const sections: DocumentSection[] = [];
    const lines = html.split(/<[^>]+>/).filter(line => line.trim());

    for (const line of lines) {
      sections.push({
        id: uuidv4(),
        type: 'paragraph',
        content: line.trim(),
      });
    }

    return sections;
  }

  private parseMarkdownToContent(markdown: string): DocumentContent {
    const sections: DocumentSection[] = [];
    const lines = markdown.split('\n');

    for (const line of lines) {
      if (line.startsWith('# ')) {
        sections.push({ id: uuidv4(), type: 'heading', level: 1, content: line.slice(2) });
      } else if (line.startsWith('## ')) {
        sections.push({ id: uuidv4(), type: 'heading', level: 2, content: line.slice(3) });
      } else if (line.startsWith('### ')) {
        sections.push({ id: uuidv4(), type: 'heading', level: 3, content: line.slice(4) });
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        sections.push({ id: uuidv4(), type: 'list', content: line.slice(2) });
      } else if (line.startsWith('```')) {
        sections.push({ id: uuidv4(), type: 'code', content: '' });
      } else if (line.trim()) {
        sections.push({ id: uuidv4(), type: 'paragraph', content: line });
      }
    }

    return { sections, metadata: {} };
  }

  private parseLatexToContent(latex: string): DocumentContent {
    const sections: DocumentSection[] = [];
    
    const titleMatch = latex.match(/\\title\{([^}]+)\}/);
    const authorMatch = latex.match(/\\author\{([^}]+)\}/);

    const sectionMatches = latex.matchAll(/\\(?:section|subsection|subsubsection|paragraph)\{([^}]+)\}/g);
    for (const match of sectionMatches) {
      const cmd = match[0].match(/\\(\w+)/)?.[1] || 'section';
      const level = cmd === 'section' ? 1 : cmd === 'subsection' ? 2 : cmd === 'subsubsection' ? 3 : 4;
      sections.push({ id: uuidv4(), type: 'heading', level, content: match[1] });
    }

    const bodyMatch = latex.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
    if (bodyMatch) {
      const paragraphs = bodyMatch[1]
        .replace(/\\[a-z]+\{[^}]*\}/g, '')
        .replace(/\\maketitle/g, '')
        .split('\n\n')
        .filter(p => p.trim());

      for (const p of paragraphs) {
        if (p.trim() && !p.includes('\\section')) {
          sections.push({ id: uuidv4(), type: 'paragraph', content: p.trim() });
        }
      }
    }

    return {
      sections,
      metadata: {
        title: titleMatch?.[1],
        author: authorMatch?.[1],
      },
    };
  }
}
