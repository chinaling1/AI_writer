import { ipcMain } from 'electron';
import { IPC_CHANNELS, DEFAULT_SETTINGS } from '../../shared/constants';
import type { AppSettings } from '../../shared/types';
import Store from 'electron-store';

const store = new Store<{ settings: AppSettings }>();

export function registerSettingsIpc() {
  ipcMain.handle(IPC_CHANNELS.SETTINGS.GET, async () => {
    const settings = store.get('settings');
    return settings || DEFAULT_SETTINGS;
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS.SET, async (_event, settings: Partial<AppSettings>) => {
    const currentSettings = store.get('settings') || DEFAULT_SETTINGS;
    const newSettings = { ...currentSettings, ...settings };
    store.set('settings', newSettings as AppSettings);
    return newSettings;
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS.RESET, async () => {
    store.set('settings', DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  });
}
