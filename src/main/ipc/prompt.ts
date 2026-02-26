import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';
import { PromptService } from '../services/prompt';

const promptService = new PromptService();

export function registerPromptIpc() {
  ipcMain.handle(IPC_CHANNELS.PROMPT.OPTIMIZE, async (_event, prompt: string) => {
    return promptService.optimizePrompt(prompt);
  });

  ipcMain.handle(IPC_CHANNELS.PROMPT.GET_TEMPLATES, async () => {
    return promptService.getTemplates();
  });

  ipcMain.handle(IPC_CHANNELS.PROMPT.SAVE_TEMPLATE, async (_event, template) => {
    return promptService.saveTemplate(template);
  });
}
