export const IPC_CHANNELS = {
  AI: {
    SEND_MESSAGE: 'ai:send-message',
    STREAM_MESSAGE: 'ai:stream-message',
    STOP_STREAM: 'ai:stop-stream',
    GET_PROVIDERS: 'ai:get-providers',
    SAVE_PROVIDER: 'ai:save-provider',
    DELETE_PROVIDER: 'ai:delete-provider',
    TEST_CONNECTION: 'ai:test-connection',
  },
  FILE: {
    OPEN: 'file:open',
    SAVE: 'file:save',
    EXPORT: 'file:export',
    READ_CONTENT: 'file:read-content',
    GET_RECENT: 'file:get-recent',
  },
  DOCUMENT: {
    CREATE: 'document:create',
    LOAD: 'document:load',
    SAVE: 'document:save',
    EXPORT_DOCX: 'document:export-docx',
    EXPORT_LATEX: 'document:export-latex',
    IMPORT: 'document:import',
  },
  SETTINGS: {
    GET: 'settings:get',
    SET: 'settings:set',
    RESET: 'settings:reset',
  },
  PROMPT: {
    OPTIMIZE: 'prompt:optimize',
    GET_TEMPLATES: 'prompt:get-templates',
    SAVE_TEMPLATE: 'prompt:save-template',
  },
  DIALOG: {
    SHOW_OPEN: 'dialog:show-open',
    SHOW_SAVE: 'dialog:show-save',
    SHOW_MESSAGE: 'dialog:show-message',
  },
  KNOWLEDGE: {
    GET_ALL: 'knowledge:get-all',
    GET: 'knowledge:get',
    CREATE: 'knowledge:create',
    UPDATE: 'knowledge:update',
    DELETE: 'knowledge:delete',
    ADD_DOCUMENT: 'knowledge:add-document',
    REMOVE_DOCUMENT: 'knowledge:remove-document',
    SEARCH: 'knowledge:search',
  },
  PAPER: {
    IMPORT_BIBTEX: 'paper:import-bibtex',
    IMPORT_RIS: 'paper:import-ris',
    IMPORT_PDF: 'paper:import-pdf',
    ANALYZE: 'paper:analyze',
    GET_REFERENCES: 'paper:get-references',
    SAVE_REFERENCE: 'paper:save-reference',
    DELETE_REFERENCE: 'paper:delete-reference',
  },
} as const;

export const DEFAULT_SETTINGS = {
  theme: 'system' as const,
  language: 'zh-CN' as const,
  defaultProvider: '',
  autoSave: true,
  autoSaveInterval: 30000,
  exportFormat: 'docx' as const,
  latexTemplate: 'article' as const,
};

export const SUPPORTED_FILE_TYPES = {
  txt: { name: '文本文件', extensions: ['txt'] },
  docx: { name: 'Word文档', extensions: ['docx'] },
  pdf: { name: 'PDF文档', extensions: ['pdf'] },
  md: { name: 'Markdown文件', extensions: ['md', 'markdown'] },
  latex: { name: 'LaTeX文件', extensions: ['tex'] },
  bibtex: { name: 'BibTeX参考文献', extensions: ['bib'] },
  ris: { name: 'RIS参考文献', extensions: ['ris'] },
  endnote: { name: 'EndNote参考文献', extensions: ['enw'] },
};

export const AI_MODELS = {
  openai: [
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo' },
    { id: 'gpt-4', name: 'GPT-4' },
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
  ],
  zhipu: [
    { id: 'glm-4', name: 'GLM-4' },
    { id: 'glm-4-flash', name: 'GLM-4-Flash' },
    { id: 'glm-3-turbo', name: 'GLM-3 Turbo' },
  ],
  wenxin: [
    { id: 'ernie-4.0', name: 'ERNIE 4.0' },
    { id: 'ernie-3.5', name: 'ERNIE 3.5' },
  ],
  qwen: [
    { id: 'qwen-max', name: 'Qwen Max' },
    { id: 'qwen-plus', name: 'Qwen Plus' },
    { id: 'qwen-turbo', name: 'Qwen Turbo' },
  ],
  deepseek: [
    { id: 'deepseek-chat', name: 'DeepSeek Chat' },
    { id: 'deepseek-coder', name: 'DeepSeek Coder' },
    { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner' },
  ],
  doubao: [
    { id: 'doubao-pro-32k', name: '豆包 Pro 32K' },
    { id: 'doubao-pro-128k', name: '豆包 Pro 128K' },
    { id: 'doubao-lite-32k', name: '豆包 Lite 32K' },
    { id: 'doubao-lite-128k', name: '豆包 Lite 128K' },
  ],
  custom: [
    { id: 'custom-model', name: '自定义模型' },
  ],
};
