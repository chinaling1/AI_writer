import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';
import { DocumentService } from '../services/document';

const documentService = new DocumentService();

export function registerDocumentIpc() {
  ipcMain.handle(IPC_CHANNELS.DOCUMENT.CREATE, async (_event, data) => {
    return documentService.createDocument(data);
  });

  ipcMain.handle(IPC_CHANNELS.DOCUMENT.LOAD, async (_event, id) => {
    return documentService.loadDocument(id);
  });

  ipcMain.handle(IPC_CHANNELS.DOCUMENT.SAVE, async (_event, data) => {
    return documentService.saveDocument(data);
  });

  ipcMain.handle(IPC_CHANNELS.DOCUMENT.EXPORT_DOCX, async (_event, data) => {
    return documentService.exportToDocx(data);
  });

  ipcMain.handle(IPC_CHANNELS.DOCUMENT.EXPORT_LATEX, async (_event, data) => {
    return documentService.exportToLatex(data);
  });

  ipcMain.handle(IPC_CHANNELS.DOCUMENT.IMPORT, async (_event, filePath) => {
    return documentService.importDocument(filePath);
  });
}
