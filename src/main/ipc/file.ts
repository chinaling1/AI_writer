import { ipcMain, dialog } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';
import { FileService } from '../services/file';

const fileService = new FileService();

export function registerFileIpc() {
  ipcMain.handle(IPC_CHANNELS.FILE.OPEN, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: '所有支持的文件', extensions: ['txt', 'docx', 'pdf', 'md', 'tex'] },
        { name: '文本文件', extensions: ['txt'] },
        { name: 'Word文档', extensions: ['docx'] },
        { name: 'PDF文档', extensions: ['pdf'] },
        { name: 'Markdown', extensions: ['md', 'markdown'] },
        { name: 'LaTeX', extensions: ['tex'] },
      ],
    });
    return result;
  });

  ipcMain.handle(IPC_CHANNELS.FILE.SAVE, async (_event, data) => {
    const result = await dialog.showSaveDialog({
      filters: [
        { name: 'Word文档', extensions: ['docx'] },
        { name: 'LaTeX', extensions: ['tex'] },
        { name: 'Markdown', extensions: ['md'] },
      ],
    });
    if (!result.canceled && result.filePath) {
      return fileService.saveFile(result.filePath, data);
    }
    return null;
  });

  ipcMain.handle(IPC_CHANNELS.FILE.EXPORT, async (_event, data) => {
    const result = await dialog.showSaveDialog({
      filters: [
        { name: 'Word文档', extensions: ['docx'] },
        { name: 'LaTeX文件', extensions: ['tex'] },
        { name: 'PDF文档', extensions: ['pdf'] },
      ],
    });
    if (!result.canceled && result.filePath) {
      return fileService.exportFile(result.filePath, data);
    }
    return null;
  });

  ipcMain.handle(IPC_CHANNELS.FILE.READ_CONTENT, async (_event, filePath) => {
    return fileService.readFile(filePath);
  });

  ipcMain.handle(IPC_CHANNELS.FILE.GET_RECENT, async () => {
    return fileService.getRecentFiles();
  });
}
