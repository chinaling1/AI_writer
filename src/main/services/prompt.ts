import type { PromptTemplate, OptimizedPrompt } from '../../shared/types';
import { v4 as uuidv4 } from 'uuid';
import Store from 'electron-store';

interface StoredData {
  templates: PromptTemplate[];
}

const store = new Store<StoredData>();

const DEFAULT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'default-1',
    name: '学术写作助手',
    description: '帮助撰写学术论文、研究报告等',
    template: '请以学术写作的风格，帮我撰写关于{topic}的内容。要求：语言正式、逻辑清晰、引用规范。',
    category: 'writing',
  },
  {
    id: 'default-2',
    name: '文档摘要生成',
    description: '自动生成文档摘要',
    template: '请对以下内容进行摘要，提取主要观点和关键信息：\n\n{content}',
    category: 'summary',
  },
  {
    id: 'default-3',
    name: '翻译助手',
    description: '高质量翻译服务',
    template: '请将以下内容翻译成{target_language}，保持原文的语气和风格：\n\n{content}',
    category: 'translation',
  },
  {
    id: 'default-4',
    name: '文档分析',
    description: '深度分析文档内容',
    template: '请分析以下文档的结构、主题和关键论点：\n\n{content}',
    category: 'analysis',
  },
];

export class PromptService {
  optimizePrompt(prompt: string): OptimizedPrompt {
    const suggestions: string[] = [];
    let optimized = prompt;

    if (prompt.length < 10) {
      suggestions.push('提示词过短，建议提供更多上下文信息');
    }

    if (!this.hasQuestionMark(prompt) && !this.hasImperative(prompt)) {
      suggestions.push('建议使用明确的问句或指令格式');
      optimized = `请${optimized}`;
    }

    if (!this.hasContext(prompt)) {
      suggestions.push('建议添加背景信息或上下文');
    }

    if (!this.hasSpecificRequest(prompt)) {
      suggestions.push('建议明确指定输出格式或期望结果');
    }

    optimized = this.addStructure(optimized, prompt);

    return {
      original: prompt,
      optimized,
      suggestions,
      context: this.analyzeContext(prompt),
    };
  }

  private hasQuestionMark(text: string): boolean {
    return text.includes('?') || text.includes('？');
  }

  private hasImperative(text: string): boolean {
    const imperatives = ['请', '帮我', '帮我', '写', '生成', '分析', '总结', '翻译', '修改', '优化'];
    return imperatives.some(word => text.startsWith(word));
  }

  private hasContext(text: string): boolean {
    const contextIndicators = ['背景', '情况', '目前', '现有', '关于', '针对', '基于'];
    return contextIndicators.some(word => text.includes(word));
  }

  private hasSpecificRequest(text: string): boolean {
    const requestIndicators = ['格式', '字数', '段落', '要点', '列表', '详细', '简洁'];
    return requestIndicators.some(word => text.includes(word));
  }

  private addStructure(optimized: string, original: string): string {
    if (original === optimized && !this.hasContext(original)) {
      const contextPrompt = '\n\n请提供详细的回答，包括：\n1. 核心内容\n2. 相关要点\n3. 具体建议（如适用）';
      return optimized + contextPrompt;
    }
    return optimized;
  }

  private analyzeContext(prompt: string): string {
    const keywords = {
      writing: ['写', '撰写', '创作', '文章', '文档', '报告'],
      analysis: ['分析', '研究', '评估', '比较', '对比'],
      translation: ['翻译', '转换', '译成'],
      summary: ['总结', '摘要', '概括', '提炼'],
      coding: ['代码', '编程', '函数', '算法', '程序'],
    };

    for (const [category, words] of Object.entries(keywords)) {
      if (words.some(word => prompt.includes(word))) {
        return category;
      }
    }

    return 'general';
  }

  getTemplates(): PromptTemplate[] {
    const stored = store.get('templates') || [];
    return [...DEFAULT_TEMPLATES, ...stored];
  }

  saveTemplate(template: Partial<PromptTemplate>): PromptTemplate {
    const templates = store.get('templates') || [];
    
    const newTemplate: PromptTemplate = {
      id: template.id || uuidv4(),
      name: template.name || '未命名模板',
      description: template.description || '',
      template: template.template || '',
      category: template.category || 'custom',
    };

    if (template.id) {
      const index = templates.findIndex(t => t.id === template.id);
      if (index >= 0) {
        templates[index] = newTemplate;
      } else {
        templates.push(newTemplate);
      }
    } else {
      templates.push(newTemplate);
    }

    store.set('templates', templates);
    return newTemplate;
  }
}
