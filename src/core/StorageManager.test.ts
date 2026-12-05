import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, StorageManager, sanitizeSettings } from './StorageManager';

beforeEach(() => localStorage.clear());

describe('StorageManager', () => {
  it('usa os padrões e registra a primeira abertura', () => {
    const storage = new StorageManager();
    const settings = storage.getSettings();
    expect(settings.wallpaper).toBe(DEFAULT_SETTINGS.wallpaper);
    expect(settings.firstRunAt).not.toBeNull();
  });

  it('persiste preferências entre instâncias', () => {
    new StorageManager().updateSettings({ wallpaper: 'noite', volume: 0.2, muted: true });
    const settings = new StorageManager().getSettings();
    expect(settings).toMatchObject({ wallpaper: 'noite', volume: 0.2, muted: true });
  });

  it('descarta dados corrompidos ou inválidos', () => {
    localStorage.setItem('larios:settings', '{nao é json');
    expect(new StorageManager().getSettings().wallpaper).toBe('xadrez');
    expect(sanitizeSettings({ wallpaper: 'x', volume: 9, motion: 'z' })).toMatchObject({
      wallpaper: 'xadrez',
      volume: 1,
      motion: 'system',
    });
  });

  it('notifica mudanças e restaura padrões', () => {
    const storage = new StorageManager();
    let calls = 0;
    storage.events.on('settings', () => calls++);
    storage.updateSettings({ wallpaper: 'listras' });
    storage.resetSettings();
    expect(calls).toBe(2);
    expect(storage.getSettings().wallpaper).toBe('xadrez');
  });

  it('isola dados por aplicativo', () => {
    const storage = new StorageManager();
    storage.app('mood').set('hoje', { valor: 3 });
    expect(storage.app('mood').get('hoje', null)).toEqual({ valor: 3 });
    expect(storage.app('us').get('hoje', 'vazio')).toBe('vazio');
    expect(localStorage.getItem('larios:app:mood:hoje')).toBe('{"valor":3}');
  });

  it('funciona em memória quando o armazenamento está bloqueado', () => {
    const storage = new StorageManager(null);
    expect(storage.isPersistent).toBe(false);
    storage.updateSettings({ volume: 0.9 });
    expect(storage.getSettings().volume).toBe(0.9);
  });
});
