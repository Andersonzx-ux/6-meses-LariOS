import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyLock } from '../components/Desktop/DesktopIcon';
import { entreAguasApp, ENTRE_AGUAS_REQUIRES } from '../apps/entre-aguas/EntreAguasApp';
import type { AppDefinition, SystemServices } from '../types';
import { AppManager } from './AppManager';
import { StorageManager } from './StorageManager';
import { WindowManager } from './WindowManager';

const notify = vi.fn();
let storage: StorageManager;
let apps: AppManager;
let openSpy: ReturnType<typeof vi.spyOn>;

const simple = (id: string): AppDefinition => ({
  id,
  title: id,
  description: '',
  icon: 'window',
  status: 'available',
  mount: (root) => {
    root.textContent = id;
  },
});

const door: AppDefinition = {
  id: 'porta',
  title: 'Porta',
  description: 'Destino',
  icon: 'falls',
  status: 'available',
  href: 'https://exemplo.test/destino/',
  requires: ['a', 'b'],
};

beforeEach(() => {
  document.body.innerHTML = '';
  notify.mockClear();
  storage = new StorageManager(null);
  const layer = document.createElement('div');
  document.body.append(layer);
  const services = () => ({ notifications: { notify }, storage }) as unknown as SystemServices;
  apps = new AppManager(new WindowManager(layer), services);
  for (const app of [simple('a'), simple('b'), door]) apps.register(app);
  openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
});

afterEach(() => openSpy.mockRestore());

describe('desbloqueio por visitas', () => {
  it('começa bloqueado e avisa quantos faltam, sem abrir nada', () => {
    expect(apps.isLocked(door)).toBe(true);
    expect(apps.open('porta')).toBeNull();
    expect(openSpy).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify.mock.calls[0]![0].message).toMatch(/2 cantinhos/);
  });

  it('abrir só um deles não libera', () => {
    apps.open('a');
    expect(apps.visited()).toEqual(['a']);
    expect(apps.missingFor(door).map((app) => app.id)).toEqual(['b']);
    apps.open('porta');
    expect(openSpy).not.toHaveBeenCalled();
    expect(notify.mock.calls.at(-1)![0].message).toMatch(/só mais um/);
  });

  it('depois de abrir todos, abre o endereço em outra guia sem expor o opener', () => {
    apps.open('a');
    apps.open('b');
    expect(apps.isLocked(door)).toBe(false);
    apps.open('porta');
    expect(openSpy).toHaveBeenCalledWith('https://exemplo.test/destino/', '_blank', 'noopener');
  });

  it('guarda as visitas no navegador, sem duplicar', () => {
    apps.open('a');
    apps.close('a');
    apps.open('a');
    expect(storage.app('sistema').get<string[]>('visitados', [])).toEqual(['a']);
  });

  it('abrir um aplicativo planejado não conta como visita', () => {
    apps.register({ ...simple('c'), id: 'c', status: 'planned', mount: undefined });
    apps.open('c');
    expect(apps.visited()).toEqual([]);
  });

  it('ignora dado corrompido no armazenamento', () => {
    storage.app('sistema').set('visitados', { x: 1 });
    expect(apps.visited()).toEqual([]);
    expect(apps.isLocked(door)).toBe(true);
  });

  it('avisa a interface quando algo muda', () => {
    const listener = vi.fn();
    apps.events.on('change', listener);
    apps.open('a');
    expect(listener).toHaveBeenCalled();
  });
});

describe('atalho do Entre Águas', () => {
  it('exige os seis aplicativos do presente e abre em outra guia', () => {
    expect(ENTRE_AGUAS_REQUIRES).toEqual(['meu-lugar-favorito', 'correio', 'dreams', 'mood', 'secret', 'us']);
    expect(entreAguasApp.href).toBe('https://andersonzx-ux.github.io/entre-aguas/');
    expect(entreAguasApp.status).toBe('available');
    expect(entreAguasApp.mount).toBeUndefined();
  });

  it('o cadeado aparece e some conforme o estado', () => {
    const button = document.createElement('button');
    const art = document.createElement('span');
    art.className = 'desk-icon__art';
    button.append(art);
    applyLock(button, door, true);
    expect(button.classList.contains('is-locked')).toBe(true);
    expect(art.querySelectorAll('.desk-icon__lock')).toHaveLength(1);
    applyLock(button, door, true);
    expect(art.querySelectorAll('.desk-icon__lock')).toHaveLength(1);
    applyLock(button, door, false);
    expect(button.classList.contains('is-locked')).toBe(false);
    expect(art.querySelector('.desk-icon__lock')).toBeNull();
    expect(button.title).toBe('Destino');
  });
});
