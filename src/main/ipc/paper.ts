import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';
import { PaperService } from '../services/paper';

const paperService = new PaperService();

export function registerPaperIpc() {
  ipcMain.handle(IPC_CHANNELS.PAPER.IMPORT_BIBTEX, async (_event, filePath: string) => {
    return paperService.importBibTeX(filePath);
  });

  ipcMain.handle(IPC_CHANNELS.PAPER.IMPORT_RIS, async (_event, filePath: string) => {
    return paperService.importRIS(filePath);
  });

  ipcMain.handle(IPC_CHANNELS.PAPER.IMPORT_PDF, async (_event, filePath: string) => {
    return paperService.importPDF(filePath);
  });

  ipcMain.handle(IPC_CHANNELS.PAPER.ANALYZE, async (_event, text: string, filename?: string) => {
    return paperService.analyzePaper(text, filename);
  });

  ipcMain.handle(IPC_CHANNELS.PAPER.GET_REFERENCES, async () => {
    return paperService.getReferences();
  });

  ipcMain.handle(IPC_CHANNELS.PAPER.SAVE_REFERENCE, async (_event, reference: Record<string, unknown>) => {
    return paperService.saveReference(reference);
  });

  ipcMain.handle(IPC_CHANNELS.PAPER.DELETE_REFERENCE, async (_event, id: string) => {
    return paperService.deleteReference(id);
  });
}
