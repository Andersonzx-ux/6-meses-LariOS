import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDefinition, SystemServices } from '../types';
import { AppManager } from './AppManager';
import { StorageManager } from './StorageManager';
import { WindowManager } from './WindowManager';

let layer: HTMLElement;
let windows: WindowManager;

const open = (title: string) =>
  windows.open({
    appId: title,
    title,
    icon: 'window',
    width: 300,
    height: 200,
    mount: (content) => {
      content.textContent = title;
    },
  });

beforeEach(() => {
  document.body.innerHTML = '';
  layer = document.createElement('div');
  document.body.append(layer);
  windows = new WindowManager(layer);
});

describe('WindowManager', () => {
  it('abre janelas, foca a última e renderiza o conteúdo', () => {
    const a = open('A');
    const b = open('B');
    expect(windows.list()).toHaveLength(2);
    expect(windows.getActiveId()).toBe(b.id);
    expect(layer.querySelectorAll('.window')).toHaveLength(2);
    expect(layer.querySelector('.window__content')?.textContent).toBe('A');
    expect(a.id).not.toBe(b.id);
  });

  it('alterna foco e atualiza a ordem de sobreposição', () => {
    const a = open('A');
    const b = open('B');
    windows.focus(a.id);
    expect(windows.getActiveId()).toBe(a.id);
    expect(windows.get(a.id)!.z).toBeGreaterThan(windows.get(b.id)!.z);
    expect(layer.querySelectorAll('.window.is-active')).toHaveLength(1);
  });

  it('minimiza, ativa a próxima janela e restaura', () => {
    const a = open('A');
    const b = open('B');
    windows.minimize(b.id);
    expect(windows.get(b.id)!.minimized).toBe(true);
    expect(windows.getActiveId()).toBe(a.id);
    windows.focus(b.id);
    expect(windows.get(b.id)!.minimized).toBe(false);
    expect(windows.getActiveId()).toBe(b.id);
  });

  it('botão da barra de tarefas minimiza a ativa e restaura a minimizada', () => {
    const a = open('A');
    windows.toggleFromTaskbar(a.id);
    expect(windows.get(a.id)!.minimized).toBe(true);
    expect(windows.getActiveId()).toBeNull();
    windows.toggleFromTaskbar(a.id);
    expect(windows.get(a.id)!.minimized).toBe(false);
    expect(windows.getActiveId()).toBe(a.id);
  });

  it('maximiza e restaura', () => {
    const a = open('A');
    windows.toggleMaximize(a.id);
    expect(layer.querySelector('.window')?.classList.contains('is-maximized')).toBe(true);
    windows.toggleMaximize(a.id);
    expect(windows.get(a.id)!.maximized).toBe(false);
  });

  it('fecha, chama a limpeza e passa o foco', () => {
    const cleanup = vi.fn();
    const a = windows.open({
      appId: 'x',
      title: 'X',
      icon: 'window',
      width: 300,
      height: 200,
      mount: () => cleanup,
    });
    const b = open('B');
    windows.close(b.id);
    windows.close(a.id);
    expect(cleanup).toHaveBeenCalledOnce();
    expect(windows.list()).toHaveLength(0);
    expect(windows.getActiveId()).toBeNull();
    expect(layer.children).toHaveLength(0);
  });

  it('mantém a janela visível ao mover', () => {
    const a = open('A');
    windows.move(a.id, -5000, 99999);
    const { x, y } = windows.get(a.id)!;
    expect(x).toBeGreaterThan(-300);
    expect(y).toBeLessThanOrEqual(window.innerHeight);
  });

  it('botões dos controles disparam as ações', () => {
    const a = open('A');
    const el = layer.querySelector<HTMLElement>('.window')!;
    el.querySelector<HTMLButtonElement>('.win-btn--minimize')!.click();
    expect(windows.get(a.id)!.minimized).toBe(true);
    windows.focus(a.id);
    el.querySelector<HTMLButtonElement>('.win-btn--maximize')!.click();
    expect(windows.get(a.id)!.maximized).toBe(true);
    el.querySelector<HTMLButtonElement>('.win-btn--close')!.click();
    expect(windows.list()).toHaveLength(0);
  });
});

describe('AppManager', () => {
  const notify = vi.fn();
  const storage = new StorageManager(null);
  const services = () => ({ notifications: { notify }, storage }) as unknown as SystemServices;
  const demo: AppDefinition = {
    id: 'demo',
    title: 'Demo',
    description: '',
    icon: 'window',
    status: 'available',
    singleInstance: true,
    mount: (root) => {
      root.textContent = 'ok';
    },
  };

  it('registra, abre uma única instância e fecha', () => {
    const apps = new AppManager(windows, services);
    apps.register(demo);
    const first = apps.open('demo');
    const second = apps.open('demo');
    expect(first?.id).toBe(second?.id);
    expect(windows.list()).toHaveLength(1);
    expect(apps.isOpen('demo')).toBe(true);
    apps.close('demo');
    expect(apps.isOpen('demo')).toBe(false);
    expect(windows.list()).toHaveLength(0);
  });

  it('aplicativo planejado apenas avisa', () => {
    const apps = new AppManager(windows, services);
    apps.register({ ...demo, id: 'futuro', status: 'planned', mount: undefined });
    expect(apps.open('futuro')).toBeNull();
    expect(notify).toHaveBeenCalledOnce();
    expect(windows.list()).toHaveLength(0);
  });

  it('rejeita registro duplicado e app disponível sem mount', () => {
    const apps = new AppManager(windows, services);
    apps.register(demo);
    expect(() => apps.register(demo)).toThrow();
    expect(() => apps.register({ ...demo, id: 'sem-mount', mount: undefined })).toThrow();
  });

  it('erro no mount mostra mensagem e não derruba o sistema', () => {
    const apps = new AppManager(windows, services);
    apps.register({
      ...demo,
      id: 'quebrado',
      mount: () => {
        throw new Error('boom');
      },
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(apps.open('quebrado')).not.toBeNull();
    expect(layer.querySelector('.app-error')).not.toBeNull();
  });
});
