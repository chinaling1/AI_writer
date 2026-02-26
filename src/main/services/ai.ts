import type { AIProvider, Message } from '../../shared/types';
import { getMainWindow } from '../index';
import { IPC_CHANNELS } from '../../shared/constants';
import Store from 'electron-store';
import { v4 as uuidv4 } from 'uuid';

interface StoredData {
  providers: AIProvider[];
}

const store = new Store<StoredData>();

interface OpenAIResponse {
  choices?: Array<{ message?: { content?: string }; delta?: { content?: string } }>;
  error?: { message?: string };
}

interface ZhipuResponse {
  choices?: Array<{ message?: { content?: string }; delta?: { content?: string } }>;
  error?: { message?: string };
}

interface WenxinResponse {
  result?: string;
  error_msg?: string;
}

interface QwenResponse {
  output?: { text?: string };
  message?: string;
}

interface DeepSeekResponse {
  choices?: Array<{ message?: { content?: string }; delta?: { content?: string } }>;
  error?: { message?: string };
}

interface DoubaoResponse {
  choices?: Array<{ message?: { content?: string }; delta?: { content?: string } }>;
  error?: { message?: string };
}

interface WenxinTokenResponse {
  access_token: string;
}

export class AIService {
  private abortController: AbortController | null = null;

  async sendMessage(data: { providerId: string; messages: Message[]; stream?: boolean }) {
    const providers = store.get('providers') || [];
    const provider = providers.find((p: AIProvider) => p.id === data.providerId);

    if (!provider) {
      throw new Error('未找到AI服务提供商');
    }

    this.abortController = new AbortController();

    try {
      const response = await this.callAI(provider, data.messages, data.stream);
      return response;
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        return { content: '', stopped: true };
      }
      throw error;
    }
  }

  private async callAI(provider: AIProvider, messages: Message[], stream?: boolean) {
    const formattedMessages = messages.map(m => ({
      role: m.role,
      content: m.content,
    }));

    switch (provider.type) {
      case 'openai':
        return this.callOpenAI(provider, formattedMessages, stream);
      case 'zhipu':
        return this.callZhipuAI(provider, formattedMessages, stream);
      case 'wenxin':
        return this.callWenxinAI(provider, formattedMessages, stream);
      case 'qwen':
        return this.callQwenAI(provider, formattedMessages, stream);
      case 'deepseek':
        return this.callDeepSeekAI(provider, formattedMessages, stream);
      case 'doubao':
        return this.callDoubaoAI(provider, formattedMessages, stream);
      default:
        throw new Error('不支持的AI服务类型');
    }
  }

  private async callOpenAI(provider: AIProvider, messages: { role: string; content: string }[], stream?: boolean) {
    const baseUrl = provider.baseUrl || 'https://api.openai.com/v1';
    
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        stream: stream || false,
      }),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json() as OpenAIResponse;
      throw new Error(error.error?.message || 'OpenAI API请求失败');
    }

    if (stream && response.body) {
      return this.handleStream(response.body, 'openai');
    }

    const data = await response.json() as OpenAIResponse;
    return { content: data.choices?.[0]?.message?.content || '' };
  }

  private async callZhipuAI(provider: AIProvider, messages: { role: string; content: string }[], stream?: boolean) {
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        stream: stream || false,
      }),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json() as ZhipuResponse;
      throw new Error(error.error?.message || '智谱AI API请求失败');
    }

    if (stream && response.body) {
      return this.handleStream(response.body, 'zhipu');
    }

    const data = await response.json() as ZhipuResponse;
    return { content: data.choices?.[0]?.message?.content || '' };
  }

  private async callWenxinAI(provider: AIProvider, messages: { role: string; content: string }[], stream?: boolean) {
    const accessToken = await this.getWenxinAccessToken(provider.apiKey);
    
    const response = await fetch(`https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/${provider.model}?access_token=${accessToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages,
        stream: stream || false,
      }),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json() as WenxinResponse;
      throw new Error(error.error_msg || '文心一言 API请求失败');
    }

    if (stream && response.body) {
      return this.handleStream(response.body, 'wenxin');
    }

    const data = await response.json() as WenxinResponse;
    return { content: data.result || '' };
  }

  private async callQwenAI(provider: AIProvider, messages: { role: string; content: string }[], stream?: boolean) {
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        input: { messages },
        parameters: { stream: stream || false },
      }),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json() as QwenResponse;
      throw new Error(error.message || '通义千问 API请求失败');
    }

    if (stream && response.body) {
      return this.handleStream(response.body, 'qwen');
    }

    const data = await response.json() as QwenResponse;
    return { content: data.output?.text || '' };
  }

  private async callDeepSeekAI(provider: AIProvider, messages: { role: string; content: string }[], stream?: boolean) {
    const baseUrl = provider.baseUrl || 'https://api.deepseek.com';
    
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        stream: stream || false,
      }),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json() as DeepSeekResponse;
      throw new Error(error.error?.message || 'DeepSeek API请求失败');
    }

    if (stream && response.body) {
      return this.handleStream(response.body, 'deepseek');
    }

    const data = await response.json() as DeepSeekResponse;
    return { content: data.choices?.[0]?.message?.content || '' };
  }

  private async callDoubaoAI(provider: AIProvider, messages: { role: string; content: string }[], stream?: boolean) {
    const baseUrl = provider.baseUrl || 'https://ark.cn-beijing.volces.com/api/v3';
    const endpointId = provider.baseUrl ? '' : '/chat/completions';
    
    const response = await fetch(`${baseUrl}${endpointId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${provider.apiKey}`,
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        stream: stream || false,
      }),
      signal: this.abortController?.signal,
    });

    if (!response.ok) {
      const error = await response.json() as DoubaoResponse;
      throw new Error(error.error?.message || '豆包 API请求失败');
    }

    if (stream && response.body) {
      return this.handleStream(response.body, 'doubao');
    }

    const data = await response.json() as DoubaoResponse;
    return { content: data.choices?.[0]?.message?.content || '' };
  }

  private async getWenxinAccessToken(apiKey: string): Promise<string> {
    const [clientId, clientSecret] = apiKey.split(':');
    const response = await fetch(`https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`);
    const data = await response.json() as WenxinTokenResponse;
    return data.access_token;
  }

  private async handleStream(body: ReadableStream<Uint8Array>, provider: string) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';
    const mainWindow = getMainWindow();

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim());

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data) as Record<string, unknown>;
            let content = '';

            switch (provider) {
              case 'openai':
              case 'zhipu':
              case 'deepseek':
              case 'doubao':
                content = (parsed.choices as Array<{ delta?: { content?: string } }>)?.[0]?.delta?.content || '';
                break;
              case 'wenxin':
                content = (parsed as WenxinResponse).result || '';
                break;
              case 'qwen':
                content = (parsed as QwenResponse).output?.text || '';
                break;
            }

            if (content && mainWindow) {
              fullContent += content;
              mainWindow.webContents.send(IPC_CHANNELS.AI.STREAM_MESSAGE, content);
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }

    return { content: fullContent };
  }

  stopStream() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  getProviders(): AIProvider[] {
    return store.get('providers') || [];
  }

  saveProvider(provider: Partial<AIProvider>): AIProvider {
    try {
      const providers = store.get('providers') || [];
      const existingIndex = providers.findIndex((p: AIProvider) => p.id === provider.id);
      
      let savedProvider: AIProvider;

      if (existingIndex >= 0 && provider.id) {
        providers[existingIndex] = { ...providers[existingIndex], ...provider } as AIProvider;
        savedProvider = providers[existingIndex];
      } else {
        const newProvider: AIProvider = {
          id: uuidv4(),
          name: provider.name || '未命名服务',
          type: provider.type || 'openai',
          apiKey: provider.apiKey || '',
          baseUrl: provider.baseUrl,
          model: provider.model || '',
          enabled: provider.enabled ?? true,
        };
        providers.push(newProvider);
        savedProvider = newProvider;
      }

      store.set('providers', providers);
      return savedProvider;
    } catch (error) {
      console.error('Failed to save provider:', error);
      throw error;
    }
  }

  deleteProvider(id: string): boolean {
    const providers = store.get('providers') || [];
    const filtered = providers.filter((p: AIProvider) => p.id !== id);
    store.set('providers', filtered);
    return true;
  }

  async testConnection(id: string): Promise<boolean> {
    const providers = store.get('providers') || [];
    const provider = providers.find((p: AIProvider) => p.id === id);

    if (!provider) {
      throw new Error('未找到AI服务提供商');
    }

    try {
      const result = await this.callAI(provider, [{ role: 'user', content: 'Hello', timestamp: Date.now(), id: 'test' }]);
      return !!result.content;
    } catch {
      return false;
    }
  }
}
