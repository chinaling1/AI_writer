import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { registerAIIpc } from './ipc/ai';
import { registerFileIpc } from './ipc/file';
import { registerDocumentIpc } from './ipc/document';
import { registerSettingsIpc } from './ipc/settings';
import { registerPromptIpc } from './ipc/prompt';
import { registerDialogIpc } from './ipc/dialog';
import { registerKnowledgeIpc } from './ipc/knowledge';
import { registerPaperIpc } from './ipc/paper';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    frame: false,
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 15, y: 15 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '../../resources/icon.png'),
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  registerAIIpc();
  registerFileIpc();
  registerDocumentIpc();
  registerSettingsIpc();
  registerPromptIpc();
  registerDialogIpc();
  registerKnowledgeIpc();
  registerPaperIpc();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}
