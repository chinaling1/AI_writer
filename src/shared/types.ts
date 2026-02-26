export interface AIProvider {
  id: string;
  name: string;
  type: 'openai' | 'zhipu' | 'wenxin' | 'qwen' | 'deepseek' | 'doubao' | 'custom';
  apiKey: string;
  baseUrl?: string;
  model: string;
  enabled: boolean;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description?: string;
  documents: KnowledgeDocument[];
  createdAt: number;
  updatedAt: number;
}

export interface KnowledgeDocument {
  id: string;
  name: string;
  type: string;
  content: string;
  summary?: string;
  embedding?: number[];
  addedAt: number;
}

export interface PaperReference {
  id: string;
  type: 'article' | 'book' | 'inproceedings' | 'phdthesis' | 'mastersthesis' | 'misc';
  title: string;
  authors: string[];
  year?: string;
  journal?: string;
  volume?: string;
  number?: string;
  pages?: string;
  publisher?: string;
  doi?: string;
  url?: string;
  abstract?: string;
  keywords?: string[];
  bibtex?: string;
}

export interface PaperAnalysis {
  title?: string;
  abstract?: string;
  authors?: string[];
  keywords?: string[];
  sections: { title: string; content: string }[];
  references: PaperReference[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  attachments?: FileAttachment[];
}

export interface FileAttachment {
  id: string;
  name: string;
  type: string;
  content: string;
  size: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  providerId: string;
  preview?: string;
}

export interface Document {
  id: string;
  title: string;
  content: DocumentContent;
  createdAt: number;
  updatedAt: number;
  format: 'docx' | 'latex' | 'markdown';
}

export interface DocumentContent {
  sections: DocumentSection[];
  metadata: DocumentMetadata;
}

export interface DocumentSection {
  id: string;
  type: 'heading' | 'paragraph' | 'list' | 'table' | 'code' | 'equation' | 'figure';
  level?: number;
  content: string;
  children?: DocumentSection[];
  style?: SectionStyle;
}

export interface SectionStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number;
  fontFamily?: string;
  alignment?: 'left' | 'center' | 'right' | 'justify';
  color?: string;
}

export interface DocumentMetadata {
  author?: string;
  title?: string;
  subject?: string;
  keywords?: string[];
  createdAt?: Date;
  modifiedAt?: Date;
}

export interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  template: string;
  category: 'writing' | 'analysis' | 'translation' | 'summary' | 'custom';
}

export interface OptimizedPrompt {
  original: string;
  optimized: string;
  suggestions: string[];
  context: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'zh-CN' | 'en-US';
  defaultProvider: string;
  autoSave: boolean;
  autoSaveInterval: number;
  exportFormat: 'docx' | 'latex' | 'pdf';
  latexTemplate: 'article' | 'report' | 'book' | 'beamer';
}

export interface ExportOptions {
  format: 'docx' | 'latex' | 'pdf' | 'markdown';
  includeMetadata: boolean;
  includeTableOfContents: boolean;
  figureFormat: 'png' | 'jpg' | 'svg' | 'pdf';
  latexEngine?: 'pdflatex' | 'xelatex' | 'lualatex';
}
