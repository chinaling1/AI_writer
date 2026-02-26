import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';
import { KnowledgeService } from '../services/knowledge';

const knowledgeService = new KnowledgeService();

export function registerKnowledgeIpc() {
  ipcMain.handle(IPC_CHANNELS.KNOWLEDGE.GET_ALL, async () => {
    return knowledgeService.getAll();
  });

  ipcMain.handle(IPC_CHANNELS.KNOWLEDGE.GET, async (_event, id: string) => {
    return knowledgeService.get(id);
  });

  ipcMain.handle(IPC_CHANNELS.KNOWLEDGE.CREATE, async (_event, data: { name: string; description?: string }) => {
    return knowledgeService.create(data);
  });

  ipcMain.handle(IPC_CHANNELS.KNOWLEDGE.UPDATE, async (_event, id: string, data: Record<string, unknown>) => {
    return knowledgeService.update(id, data);
  });

  ipcMain.handle(IPC_CHANNELS.KNOWLEDGE.DELETE, async (_event, id: string) => {
    return knowledgeService.delete(id);
  });

  ipcMain.handle(
    IPC_CHANNELS.KNOWLEDGE.ADD_DOCUMENT,
    async (_event, knowledgeBaseId: string, document: Record<string, unknown>) => {
      return knowledgeService.addDocument(knowledgeBaseId, document as Parameters<typeof knowledgeService.addDocument>[1]);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.KNOWLEDGE.REMOVE_DOCUMENT,
    async (_event, knowledgeBaseId: string, documentId: string) => {
      return knowledgeService.removeDocument(knowledgeBaseId, documentId);
    }
  );

  ipcMain.handle(IPC_CHANNELS.KNOWLEDGE.SEARCH, async (_event, query: string, knowledgeBaseId?: string) => {
    return knowledgeService.search(query, knowledgeBaseId);
  });
}
