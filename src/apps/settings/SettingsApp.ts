import { WALLPAPERS } from '../../core/wallpapers';
import type { AppDefinition, MotionPreference, WallpaperId } from '../../types';
import { el } from '../../utils/dom';
import './settings.css';

const MOTION_LABELS: Record<MotionPreference, string> = {
  system: 'Seguir o dispositivo',
  reduce: 'Reduzir movimento',
  full: 'Movimento normal',
};

export const settingsApp: AppDefinition = {
  id: 'settings',
  title: 'Configurações',
  description: 'Papel de parede, sons e preferências visuais.',
  icon: 'settings',
  status: 'available',
  desktop: true,
  menu: 'system',
  singleInstance: true,
  window: { width: 480, height: 500, minWidth: 320, minHeight: 360 },
  mount(root, { services }) {
    const { storage, audio } = services;
    let settings = storage.getSettings();
    let uid = 0;
    const nextId = (name: string) => `settings-${name}-${++uid}`;

    /* ----- Papel de parede ----- */
    const wallpaperList = el('div', {
      class: 'settings__wallpapers',
      attrs: { role: 'radiogroup', 'aria-label': 'Papel de parede' },
    });
    const wallpaperButtons = new Map<WallpaperId, HTMLButtonElement>();
    for (const wallpaper of WALLPAPERS) {
      const thumb = el('span', { class: 'wallpaper-thumb__preview', attrs: { 'aria-hidden': 'true' } });
      thumb.style.background = wallpaper.background;
      const button = el(
        'button',
        { class: 'wallpaper-thumb', attrs: { type: 'button', role: 'radio', 'aria-checked': 'false' } },
        thumb,
        el('span', { class: 'wallpaper-thumb__name', text: wallpaper.name }),
      );
      button.addEventListener('click', () => {
        audio.play('click');
        storage.updateSettings({ wallpaper: wallpaper.id });
      });
      wallpaperButtons.set(wallpaper.id, button);
      wallpaperList.append(button);
    }

    /* ----- Som ----- */
    const volumeId = nextId('volume');
    const volume = el('input', {
      class: 'settings__range',
      attrs: { id: volumeId, type: 'range', min: '0', max: '100', step: '5' },
    });
    const volumeValue = el('output', { class: 'settings__value', attrs: { for: volumeId } });
    volume.addEventListener('input', () =>
      storage.updateSettings({ volume: Number(volume.value) / 100 }),
    );
    volume.addEventListener('change', () => audio.play('notify'));

    const mutedId = nextId('muted');
    const muted = el('input', { attrs: { id: mutedId, type: 'checkbox' } });
    muted.addEventListener('change', () => storage.updateSettings({ muted: muted.checked }));

    /* ----- Movimento ----- */
    const motionId = nextId('motion');
    const motion = el('select', { class: 'settings__select', attrs: { id: motionId } });
    for (const [value, label] of Object.entries(MOTION_LABELS)) {
      motion.append(el('option', { text: label, attrs: { value } }));
    }
    motion.addEventListener('change', () =>
      storage.updateSettings({ motion: motion.value as MotionPreference }),
    );

    const reset = el('button', { class: 'btn', text: 'Restaurar padrões', attrs: { type: 'button' } });
    reset.addEventListener('click', () => {
      storage.resetSettings();
      services.notifications.notify({
        title: 'Configurações',
        message: 'As preferências voltaram ao padrão.',
        icon: 'settings',
      });
    });

    const field = (label: HTMLElement | string, control: Node, forId?: string) =>
      el(
        'div',
        { class: 'settings__field' },
        typeof label === 'string' ? el('label', { text: label, attrs: forId ? { for: forId } : {} }) : label,
        control,
      );

    root.append(
      el(
        'div',
        { class: 'settings' },
        el(
          'fieldset',
          { class: 'settings__group' },
          el('legend', { text: 'Papel de parede' }),
          wallpaperList,
        ),
        el(
          'fieldset',
          { class: 'settings__group' },
          el('legend', { text: 'Som' }),
          field('Volume', el('div', { class: 'settings__row' }, volume, volumeValue), volumeId),
          field(el('label', { text: 'Sons do sistema silenciados', attrs: { for: mutedId } }), muted),
        ),
        el(
          'fieldset',
          { class: 'settings__group' },
          el('legend', { text: 'Preferências visuais' }),
          field('Animações', motion, motionId),
        ),
        el('p', {
          class: 'settings__hint',
          text: storage.isPersistent
            ? 'As preferências ficam salvas neste navegador.'
            : 'O navegador bloqueou o armazenamento: as preferências valem só nesta sessão.',
        }),
        el('div', { class: 'settings__actions' }, reset),
      ),
    );

    const sync = () => {
      for (const [id, button] of wallpaperButtons) {
        button.setAttribute('aria-checked', String(id === settings.wallpaper));
      }
      volume.value = String(Math.round(settings.volume * 100));
      volumeValue.textContent = `${volume.value}%`;
      volume.disabled = settings.muted;
      muted.checked = settings.muted;
      motion.value = settings.motion;
    };
    sync();

    const off = storage.events.on('settings', (next) => {
      settings = next;
      sync();
    });
    return { destroy: off };
  },
};
