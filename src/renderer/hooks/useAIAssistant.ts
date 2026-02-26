import { useState, useCallback } from 'react';
import type { AIAction } from '../components/EditorToolbar';
import type { FileAttachment } from '@shared/types';
import { api } from '../store/AppContext';

interface UseAIAssistantProps {
  providerId?: string;
  onError?: (error: Error) => void;
}

const ACTION_PROMPTS: Record<AIAction, (text: string, attachments?: FileAttachment[]) => string> = {
  polish: (text, attachments) => {
    let prompt = `请润色以下文本，使其更加流畅、专业，保持原意不变：\n\n${text}`;
    if (attachments && attachments.length > 0) {
      prompt = `参考以下文件内容，请润色文本：\n\n文件内容：\n${attachments.map(a => a.content).join('\n\n')}\n\n待润色文本：\n${text}`;
    }
    return prompt;
  },
  translate: (text, attachments) => {
    let prompt = `请将以下文本翻译成英文（如果是英文则翻译成中文）：\n\n${text}`;
    if (attachments && attachments.length > 0) {
      prompt = `参考以下文件内容，请翻译文本：\n\n文件内容：\n${attachments.map(a => a.content).join('\n\n')}\n\n待翻译文本：\n${text}`;
    }
    return prompt;
  },
  summarize: (text, attachments) => {
    let prompt = `请总结以下文本的核心内容，提取关键信息：\n\n${text}`;
    if (attachments && attachments.length > 0) {
      prompt = `请总结以下文件和文本的核心内容：\n\n文件内容：\n${attachments.map(a => `【${a.name}】\n${a.content}`).join('\n\n')}\n\n文本：\n${text}`;
    }
    return prompt;
  },
  expand: (text, attachments) => {
    let prompt = `请扩写以下文本，增加更多细节和内容，保持原有风格：\n\n${text}`;
    if (attachments && attachments.length > 0) {
      prompt = `参考以下文件内容，请扩写文本：\n\n文件内容：\n${attachments.map(a => a.content).join('\n\n')}\n\n待扩写文本：\n${text}`;
    }
    return prompt;
  },
  rewrite: (text, attachments) => {
    let prompt = `请改写以下文本，用不同的表达方式重新组织语言：\n\n${text}`;
    if (attachments && attachments.length > 0) {
      prompt = `参考以下文件内容，请改写文本：\n\n文件内容：\n${attachments.map(a => a.content).join('\n\n')}\n\n待改写文本：\n${text}`;
    }
    return prompt;
  },
  explain: (text, attachments) => {
    let prompt = `请解释以下文本的含义，帮助理解其中的概念和逻辑：\n\n${text}`;
    if (attachments && attachments.length > 0) {
      prompt = `请解释以下文件和文本的含义：\n\n文件内容：\n${attachments.map(a => `【${a.name}】\n${a.content}`).join('\n\n')}\n\n文本：\n${text}`;
    }
    return prompt;
  },
};

export const useAIAssistant = ({ providerId, onError }: UseAIAssistantProps = {}) => {
  const [isLoading, setIsLoading] = useState(false);

  const processText = useCallback(async (action: AIAction, text: string, attachments?: FileAttachment[]): Promise<string> => {
    setIsLoading(true);

    try {
      const prompt = ACTION_PROMPTS[action](text, attachments);

      if (api.ai.sendMessage) {
        const response = await api.ai.sendMessage({
          providerId: providerId || 'default',
          messages: [{ role: 'user', content: prompt }],
        });
        return response.content;
      }

      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

      const mockResponses: Record<AIAction, (t: string, a?: FileAttachment[]) => string> = {
        polish: (t, a) => `【润色后】${t.replace(/\s+/g, ' ').trim()}${a ? `\n\n(已参考 ${a.length} 个附件)` : ''}`,
        translate: (t, a) => `【翻译结果】This is the translated version of: "${t.slice(0, 50)}..."${a ? `\n\n(已参考 ${a.length} 个附件)` : ''}`,
        summarize: (t, a) => `【摘要】${t.slice(0, 100)}...的核心内容已提取。${a ? `\n\n(已分析 ${a.length} 个附件)` : ''}`,
        expand: (t, a) => `【扩写】${t}\n\n在此基础上，我们可以进一步探讨相关内容...${a ? `\n\n(已参考 ${a.length} 个附件)` : ''}`,
        rewrite: (t) => `【改写】${t.split('').reverse().join('').slice(0, 50)}...`,
        explain: (t, a) => `【解释】这段文本的含义是：${t.slice(0, 80)}...${a ? `\n\n(已分析 ${a.length} 个附件)` : ''}`,
      };

      return mockResponses[action](text, attachments);
    } catch (error) {
      onError?.(error as Error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [providerId, onError]);

  const chat = useCallback(async (message: string): Promise<string> => {
    setIsLoading(true);

    try {
      if (api.ai.sendMessage) {
        const response = await api.ai.sendMessage({
          providerId: providerId || 'default',
          messages: [{ role: 'user', content: message }],
        });
        return response.content;
      }

      await new Promise(resolve => setTimeout(resolve, 800));
      return `这是对"${message.slice(0, 30)}..."的AI回复。在Electron环境中配置AI服务后，将获得真实的AI响应。`;
    } catch (error) {
      onError?.(error as Error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [providerId, onError]);

  return {
    processText,
    chat,
    isLoading,
  };
};

export default useAIAssistant;
