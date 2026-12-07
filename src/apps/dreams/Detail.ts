import { el, svgToElement } from '../../utils/dom';
import { burstHearts, centerIn, motionReduced } from '../meu-lugar-favorito/effects';
import { categoryLabel, COPY, LIMITS, type Realized } from './data';
import { dreamIconSvg, skyStarSvg } from './icons';
import { photoSrc, readPhoto } from './photo';
import { cleanDate, formatDate, type CompleteInput, type DreamStatus, type ResolvedDream } from './store';

export interface DetailDeps {
  dream: ResolvedDream;
  /** Data, recordação e foto guardadas antes (para preencher o formulário). */
  recollection: Realized;
  onBack: () => void;
  onWaiting: (waiting: boolean) => ResolvedDream | undefined;
  onComplete: (input: CompleteInput) => ResolvedDream | undefined;
  onUndo: () => ResolvedDream | undefined;
  /** Para testes; por padrão lê e reduz o arquivo. */
  loadPhoto?: (file: File) => Promise<string>;
}

export interface DetailHandle {
  element: HTMLElement;
  focus(): void;
  destroy(): void;
}

const STATUS_TEXT: Record<DreamStatus, string> = { dream: COPY.statusDream, waiting: COPY.statusWaiting, done: COPY.statusDone };
const today = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/** Os detalhes de um sonho: texto, "Esse sonho ainda nos espera" e a lembrança de quando foi vivido. */
export function createDetail(deps: DetailDeps): DetailHandle {
  let dream = deps.dream;
  let editing = false;
  let bubbleTimer: number | undefined;
  let glowTimer: number | undefined;
  const loadPhoto = deps.loadPhoto ?? readPhoto;

  const heading = el('h2', { class: 'drm-dream__title', text: dream.name, attrs: { tabindex: '-1' } });
  const chip = el('span', { class: 'drm-chip' });
  const starSlot = el('span', { class: 'drm-hero__star', attrs: { 'aria-hidden': 'true' } });
  const hero = el(
    'header',
    { class: 'drm-hero' },
    el('span', { class: 'drm-hero__tile', attrs: { 'aria-hidden': 'true' } }, svgToElement(dreamIconSvg(dream.icon, 72))),
    el('div', { class: 'drm-hero__text' }, el('span', { class: 'drm-tag', text: categoryLabel(dream.category) }), heading, chip),
    el('div', { class: 'drm-hero__sky', attrs: { 'aria-hidden': 'true' } }, starSlot),
  );

  const bubble = el('p', { class: 'drm-bubble', attrs: { role: 'status' } });
  bubble.hidden = true;
  const actions = el('div', { class: 'drm-actions' });

  const showBubble = (message: string): void => {
    window.clearTimeout(bubbleTimer);
    bubble.textContent = message;
    bubble.hidden = false;
    bubble.classList.remove('is-shown');
    void bubble.offsetWidth; // reinicia a animação
    bubble.classList.add('is-shown');
    bubbleTimer = window.setTimeout(() => bubble.classList.remove('is-shown'), 9000);
    bubble.scrollIntoView?.({ block: 'nearest' });
  };

  /** A estrela brilha por alguns instantes e solta corações. */
  const celebrate = (): void => {
    if (motionReduced()) return;
    hero.classList.remove('is-glow');
    void hero.offsetWidth;
    hero.classList.add('is-glow');
    window.clearTimeout(glowTimer);
    glowTimer = window.setTimeout(() => hero.classList.remove('is-glow'), 1800);
    burstHearts(root, centerIn(root, starSlot), 9);
  };

  /* ------------------------------- Formulário ------------------------------- */
  function buildForm(): HTMLElement {
    let photo = deps.recollection.photo;
    const date = el('input', { class: 'drm-input', attrs: { type: 'date', id: 'drm-date', max: today() } });
    date.value = cleanDate(deps.recollection.date) ?? today();
    const memory = el('textarea', { class: 'drm-input drm-textarea', attrs: { id: 'drm-memory', rows: '4', maxlength: String(LIMITS.memory), placeholder: COPY.formMemoryHint } });
    memory.value = deps.recollection.memory ?? '';

    const preview = el('div', { class: 'drm-photo' });
    const error = el('p', { class: 'drm-error', attrs: { role: 'alert' } });
    error.hidden = true;
    const file = el('input', { class: 'drm-file', attrs: { type: 'file', accept: 'image/*', id: 'drm-photo', tabindex: '-1' } });
    const pick = el('button', { class: 'btn drm-photo__pick', attrs: { type: 'button' } });
    const remove = el('button', { class: 'btn btn--small drm-photo__remove', text: COPY.formPhotoRemove, attrs: { type: 'button' } });
    const drawPhoto = (): void => {
      preview.replaceChildren(...(photo ? [el('img', { class: 'drm-photo__img', attrs: { src: photoSrc(photo), alt: 'Foto escolhida', draggable: 'false' } })] : []));
      preview.hidden = !photo;
      pick.textContent = photo ? COPY.formPhotoChange : COPY.formPhotoPick;
      remove.hidden = !photo;
    };
    drawPhoto();
    pick.addEventListener('click', () => file.click());
    remove.addEventListener('click', () => {
      photo = undefined;
      error.hidden = true;
      drawPhoto();
    });
    file.addEventListener('change', () => {
      const chosen = file.files?.[0];
      if (!chosen) return;
      error.hidden = true;
      loadPhoto(chosen)
        .then((result) => {
          photo = result;
          drawPhoto();
        })
        .catch(() => {
          error.textContent = COPY.formPhotoError;
          error.hidden = false;
        });
      file.value = '';
    });

    const save = el('button', { class: 'btn btn--primary drm-save', text: COPY.formSave, attrs: { type: 'submit' } });
    const cancel = el('button', { class: 'btn drm-cancel', text: COPY.formCancel, attrs: { type: 'button' } });
    cancel.addEventListener('click', () => {
      editing = false;
      renderActions();
    });

    const form = el(
      'form',
      { class: 'drm-form', attrs: { novalidate: '' } },
      el('label', { class: 'drm-label', text: COPY.formDate, attrs: { for: 'drm-date' } }),
      date,
      el('label', { class: 'drm-label', text: COPY.formMemory, attrs: { for: 'drm-memory' } }),
      memory,
      el('span', { class: 'drm-label', text: COPY.formPhoto }),
      preview,
      el('div', { class: 'drm-form__row' }, pick, remove, file),
      error,
      el('div', { class: 'drm-form__buttons' }, save, cancel),
    );
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const wasDone = dream.status === 'done';
      const next = deps.onComplete({ date: date.value, memory: memory.value, ...(photo ? { photo } : {}) });
      if (!next) return;
      dream = next;
      editing = false;
      render();
      if (!wasDone) {
        showBubble(COPY.doneMessage);
        celebrate();
      }
      heading.focus(); // volta ao topo, onde a estrela brilha e a mensagem aparece
    });
    return form;
  }

  /* --------------------------------- Ações --------------------------------- */
  function renderActions(): void {
    if (editing) {
      actions.replaceChildren(buildForm());
      actions.querySelector<HTMLElement>('#drm-date')?.focus();
      return;
    }
    if (dream.status === 'done') {
      const realized = dream.realized ?? {};
      const when = formatDate(realized.date);
      const edit = el('button', { class: 'btn drm-edit', text: COPY.editMemory, attrs: { type: 'button' } });
      const undo = el('button', { class: 'btn btn--small drm-undo', text: COPY.undoDone, attrs: { type: 'button' } });
      edit.addEventListener('click', () => {
        editing = true;
        renderActions();
      });
      undo.addEventListener('click', () => {
        const next = deps.onUndo();
        if (!next) return;
        dream = next;
        bubble.classList.remove('is-shown');
        render();
        actions.querySelector<HTMLElement>('.drm-wait')?.focus();
      });
      actions.replaceChildren(
        el(
          'section',
          { class: 'drm-memory', attrs: { 'aria-label': COPY.memoryTitle } },
          el('span', { class: 'drm-memory__stamp', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyStarSvg(true, 22))),
          el('h3', { class: 'drm-memory__title', text: COPY.memoryTitle }),
          when ? el('p', { class: 'drm-memory__date', text: when }) : null,
          realized.photo ? el('img', { class: 'drm-memory__photo', attrs: { src: photoSrc(realized.photo), alt: `Foto de ${dream.name}`, loading: 'lazy', draggable: 'false' } }) : null,
          el('p', { class: `drm-memory__text${realized.memory ? '' : ' is-empty'}`, text: realized.memory ?? COPY.memoryEmpty }),
        ),
        el('div', { class: 'drm-actions__row' }, edit, undo),
      );
      return;
    }

    const waiting = dream.status === 'waiting';
    const wait = el('button', { class: `btn drm-wait${waiting ? ' is-on' : ''}`, attrs: { type: 'button', 'aria-pressed': String(waiting) } }, el('span', { class: 'drm-wait__star', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyStarSvg(false, 18))), el('span', { text: COPY.waitButton }));
    const done = el('button', { class: 'btn btn--primary drm-done', text: COPY.doneButton, attrs: { type: 'button' } });
    wait.addEventListener('click', () => {
      const next = deps.onWaiting(!waiting);
      if (!next) return;
      dream = next;
      render();
      actions.querySelector<HTMLElement>('.drm-wait')?.focus();
      if (next.status === 'waiting') {
        showBubble(COPY.waitMessage);
        celebrate();
      } else {
        showBubble(COPY.waitOff);
      }
    });
    done.addEventListener('click', () => {
      editing = true;
      renderActions();
    });
    actions.replaceChildren(el('div', { class: 'drm-actions__row' }, wait, done));
  }

  function render(): void {
    chip.textContent = STATUS_TEXT[dream.status];
    chip.className = `drm-chip is-${dream.status}`;
    hero.className = `drm-hero is-${dream.status}${hero.classList.contains('is-glow') ? ' is-glow' : ''}`;
    starSlot.replaceChildren(svgToElement(skyStarSvg(dream.status === 'done', 56)));
    renderActions();
  }

  const back = el('button', { class: 'btn drm-back', text: `\u2190 ${COPY.back}`, attrs: { type: 'button' } });
  back.addEventListener('click', deps.onBack);

  const root = el(
    'article',
    { class: 'drm-detail', attrs: { 'aria-labelledby': 'drm-dream-title' } },
    back,
    hero,
    bubble,
    el('p', { class: 'drm-dream__description', text: dream.description }),
    dream.message ? el('blockquote', { class: 'drm-dream__message' }, el('p', { text: dream.message })) : null,
    actions,
  );
  heading.id = 'drm-dream-title';
  render();

  return {
    element: root,
    focus: () => heading.focus(),
    destroy: () => {
      window.clearTimeout(bubbleTimer);
      window.clearTimeout(glowTimer);
    },
  };
}
