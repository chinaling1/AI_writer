import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';
import { AIService } from '../services/ai';

const aiService = new AIService();

export function registerAIIpc() {
  ipcMain.handle(IPC_CHANNELS.AI.SEND_MESSAGE, async (_event, data) => {
    return aiService.sendMessage(data);
  });

  ipcMain.handle(IPC_CHANNELS.AI.STOP_STREAM, async () => {
    aiService.stopStream();
    return true;
  });

  ipcMain.handle(IPC_CHANNELS.AI.GET_PROVIDERS, async () => {
    return aiService.getProviders();
  });

  ipcMain.handle(IPC_CHANNELS.AI.SAVE_PROVIDER, async (_event, provider) => {
    return aiService.saveProvider(provider);
  });

  ipcMain.handle(IPC_CHANNELS.AI.DELETE_PROVIDER, async (_event, id) => {
    return aiService.deleteProvider(id);
  });

  ipcMain.handle(IPC_CHANNELS.AI.TEST_CONNECTION, async (_event, id) => {
    return aiService.testConnection(id);
  });
}
