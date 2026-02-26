import { ipcMain, dialog, MessageBoxOptions } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants';

export function registerDialogIpc() {
  ipcMain.handle(IPC_CHANNELS.DIALOG.SHOW_OPEN, async (_event, options) => {
    return dialog.showOpenDialog(options);
  });

  ipcMain.handle(IPC_CHANNELS.DIALOG.SHOW_SAVE, async (_event, options) => {
    return dialog.showSaveDialog(options);
  });

  ipcMain.handle(IPC_CHANNELS.DIALOG.SHOW_MESSAGE, async (_event, options: MessageBoxOptions) => {
    return dialog.showMessageBox(options);
  });
}
