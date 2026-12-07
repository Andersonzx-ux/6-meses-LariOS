import { el, svgToElement } from '../../utils/dom';
import { CATEGORIES, COPY, LIMITS, type DreamCategory, type DreamIcon } from './data';
import { dreamIconSvg, ICON_NAMES } from './icons';
import type { NewDreamInput } from './store';

export interface AddDreamDeps {
  /** Categoria que já vinha selecionada no céu. */
  category?: DreamCategory;
  /** Há espaço para mais um? */
  canAdd: boolean;
  onCancel: () => void;
  /** Guarda o sonho; quem chama volta para o céu. */
  onSave: (input: NewDreamInput) => void;
}

export interface AddDreamHandle {
  element: HTMLElement;
  focus(): void;
}

/** O formulário de um sonho novo: só o nome é obrigatório. */
export function createAddDream(deps: AddDreamDeps): AddDreamHandle {
  let category: DreamCategory = deps.category ?? 'aventuras';
  let icon: DreamIcon = 'star';

  const name = el('input', { class: 'drm-input', attrs: { id: 'drm-name', type: 'text', maxlength: String(LIMITS.name), placeholder: COPY.fieldNamePlaceholder, autocomplete: 'off', 'aria-describedby': 'drm-name-error' } });
  const error = el('p', { class: 'drm-error', text: COPY.nameRequired, attrs: { id: 'drm-name-error', role: 'alert' } });
  error.hidden = true;
  const description = el('textarea', { class: 'drm-input drm-textarea', attrs: { id: 'drm-description', rows: '3', maxlength: String(LIMITS.description), placeholder: COPY.fieldDescriptionPlaceholder } });
  const message = el('textarea', { class: 'drm-input drm-textarea', attrs: { id: 'drm-message', rows: '2', maxlength: String(LIMITS.message), placeholder: COPY.fieldMessagePlaceholder } });

  /** Escolha única entre opções, como um grupo de botões que funciona com teclado e toque. */
  const choice = <T extends string>(options: ReadonlyArray<{ value: T; label: string; art?: SVGElement }>, current: () => T, set: (value: T) => void, className: string, groupLabel: string): HTMLElement => {
    const group = el('div', { class: className, attrs: { role: 'radiogroup', 'aria-label': groupLabel } });
    const buttons = options.map((option) => {
      const button = el('button', { class: `${className}__option`, attrs: { type: 'button', role: 'radio', 'data-value': option.value, 'aria-label': option.label } });
      if (option.art) button.append(option.art);
      else button.append(el('span', { text: option.label }));
      button.addEventListener('click', () => {
        set(option.value);
        sync();
      });
      return button;
    });
    const sync = (): void => {
      buttons.forEach((button, i) => {
        const on = options[i]?.value === current();
        button.setAttribute('aria-checked', String(on));
        button.classList.toggle('is-on', on);
        button.tabIndex = on ? 0 : -1;
      });
    };
    group.addEventListener('keydown', (event) => {
      const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const index = options.findIndex((option) => option.value === current());
      const next = options[(index + step + options.length) % options.length];
      if (!next) return;
      set(next.value);
      sync();
      group.querySelector<HTMLElement>(`[data-value="${next.value}"]`)?.focus();
    });
    group.append(...buttons);
    sync();
    return group;
  };

  const categories = choice(CATEGORIES.map((entry) => ({ value: entry.id, label: entry.label })), () => category, (value) => (category = value), 'drm-choice', COPY.fieldCategory);
  const icons = choice(
    ICON_NAMES.map((value) => ({ value, label: value, art: svgToElement(dreamIconSvg(value, 36)) })),
    () => icon,
    (value) => (icon = value),
    'drm-icons',
    COPY.fieldIcon,
  );
  for (const art of icons.querySelectorAll('button')) art.setAttribute('aria-label', `Desenho: ${art.dataset.value ?? ''}`);

  const save = el('button', { class: 'btn btn--primary drm-save', text: COPY.addSave, attrs: { type: 'submit' } });
  const cancel = el('button', { class: 'btn drm-cancel', text: COPY.addCancel, attrs: { type: 'button' } });
  cancel.addEventListener('click', deps.onCancel);
  const full = el('p', { class: 'drm-error', text: COPY.full });
  full.hidden = deps.canAdd;
  if (!deps.canAdd) save.disabled = true;

  const form = el(
    'form',
    { class: 'drm-form drm-form--add', attrs: { novalidate: '' } },
    el('label', { class: 'drm-label', text: COPY.fieldName, attrs: { for: 'drm-name' } }),
    name,
    error,
    el('span', { class: 'drm-label', text: COPY.fieldCategory }),
    categories,
    el('label', { class: 'drm-label', text: COPY.fieldDescription, attrs: { for: 'drm-description' } }),
    description,
    el('label', { class: 'drm-label', text: COPY.fieldMessage, attrs: { for: 'drm-message' } }),
    message,
    el('span', { class: 'drm-label', text: COPY.fieldIcon }),
    icons,
    full,
    el('div', { class: 'drm-form__buttons' }, save, cancel),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!name.value.trim()) {
      error.hidden = false;
      name.setAttribute('aria-invalid', 'true');
      name.focus();
      return;
    }
    deps.onSave({ name: name.value, category, description: description.value, message: message.value, icon });
  });
  name.addEventListener('input', () => {
    error.hidden = true;
    name.removeAttribute('aria-invalid');
  });

  const back = el('button', { class: 'btn drm-back', text: `\u2190 ${COPY.back}`, attrs: { type: 'button' } });
  back.addEventListener('click', deps.onCancel);

  const element = el(
    'section',
    { class: 'drm-add-view', attrs: { 'aria-label': COPY.addTitle } },
    back,
    el('h2', { class: 'drm-dream__title', text: COPY.addTitle }),
    el('p', { class: 'drm-subtitle', text: COPY.addIntro }),
    form,
  );

  return { element, focus: () => name.focus() };
}
