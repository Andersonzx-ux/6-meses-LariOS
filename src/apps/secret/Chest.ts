import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { burstHearts, centerIn, motionReduced } from '../meu-lugar-favorito/effects';
import { chestGrid, CHEST, HIDDEN_GRIDS, HIDDEN_PX, objectGrid, objectSvg, OBJECT_PX } from './art';
import { COPY, PROVISIONAL, type Hidden, type Secret } from './data';
import { CHEST_SPOT, SPOTS, type Spot } from './layout';
import type { DiscoveryStore } from './store';

export interface ChestDeps {
  secrets: readonly Secret[];
  last: Secret;
  hidden: readonly Hidden[];
  store: DiscoveryStore;
  onOpen: (id: string) => void;
}

export interface ChestHandle {
  element: HTMLElement;
  focusSecret(id: string): void;
  destroy(): void;
}

function place(node: HTMLElement, spot: Spot): void {
  node.style.setProperty('--x', `${spot.wide[0]}%`);
  node.style.setProperty('--y', `${spot.wide[1]}%`);
  node.style.setProperty('--mx', `${spot.tall[0]}%`);
  node.style.setProperty('--my', `${spot.tall[1]}%`);
}

/** O baú de segredos: apresentação, o baú no centro e os objetos secretos ao redor. */
export function createChest(deps: ChestDeps): ChestHandle {
  const { store } = deps;
  const reduced = motionReduced();
  const objects = new Map<string, HTMLButtonElement>();

  /* ------------------------------- Apresentação ------------------------------- */
  const padlock = svgToElement(objectSvg(objectGrid('padlock', false), 5, 'sec-pixel'));
  const spark = svgToElement(pixelSvg(MOTIFS.sparkle, 21, PALETTE, 'sec-pixel'));
  const intro = el(
    'section',
    { class: 'sec-intro', attrs: { 'aria-label': 'Apresentação' } },
    el('span', { class: 'sec-intro__lock', attrs: { 'aria-hidden': 'true' } }, padlock),
    el('span', { class: 'sec-intro__spark', attrs: { 'aria-hidden': 'true' } }, spark),
    el(
      'div',
      { class: 'sec-intro__text' },
      ...COPY.introLines.map((line, i) => {
        const p = el('p', { class: i === 0 ? 'sec-intro__hush' : 'sec-intro__line', text: line });
        if (!reduced) p.style.animationDelay = `${0.15 + i * 0.35}s`;
        return p;
      }),
    ),
  );

  /* ---------------------------------- O baú ---------------------------------- */
  const stage = el('div', { class: `sec-stage${reduced ? '' : ' is-entering'}`, attrs: { role: 'group', 'aria-label': COPY.chestLabel } });

  const whisper = el('p', { class: 'sec-whisper', attrs: { role: 'status' } });
  whisper.hidden = true;
  let whisperTimer: number | undefined;
  const reveal = (message: string, at: HTMLElement): void => {
    window.clearTimeout(whisperTimer);
    whisper.textContent = message;
    whisper.hidden = false;
    whisper.classList.remove('is-shown');
    void whisper.offsetWidth; // reinicia a animação
    whisper.classList.add('is-shown');
    burstHearts(stage, centerIn(stage, at), 7);
    whisperTimer = window.setTimeout(() => whisper.classList.remove('is-shown'), 8000);
  };

  // Escondidinhos ficam atrás do baú; o da chave só mostra a pontinha.
  for (const item of deps.hidden) {
    const spot = SPOTS[item.id];
    if (!spot) continue;
    const found = store.isFound(item.id);
    const button = el(
      'button',
      { class: `sec-hidden sec-hidden--${item.kind}${found ? ' is-found' : ''}`, attrs: { type: 'button', 'data-hidden-id': item.id, 'aria-label': item.kind === 'key' ? 'Uma chavinha' : item.kind === 'star' ? 'Uma estrelinha' : 'Um coraçãozinho' } },
      svgToElement(objectSvg(HIDDEN_GRIDS[item.kind], HIDDEN_PX[item.kind], 'sec-pixel')),
    );
    place(button, spot);
    button.addEventListener('click', () => {
      store.mark(item.id);
      button.classList.add('is-found');
      reveal(item.message, button);
      hiddenCount.textContent = hiddenText();
      hiddenCount.hidden = store.countOf(deps.hidden.map((h) => h.id)) === 0;
    });
    stage.append(button);
  }

  const chest = el('span', { class: 'sec-chest', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(chestGrid(), CHEST.width * 7, PALETTE, 'sec-pixel')));
  place(chest, CHEST_SPOT);
  const glow = el('span', { class: 'sec-glow', attrs: { 'aria-hidden': 'true' } });
  place(glow, CHEST_SPOT);
  stage.append(glow, chest);

  const secrets = [...deps.secrets, deps.last];
  secrets.forEach((secret, index) => {
    const spot = SPOTS[secret.id];
    if (!spot) return;
    const found = store.isFound(secret.id);
    const state = found ? COPY.stateFound : COPY.stateNew;
    const button = el(
      'button',
      {
        class: `sec-obj sec-obj--${secret.kind}${found ? ' is-found' : ' is-new'}${secret.special ? ' is-special' : ''}`,
        attrs: { type: 'button', 'data-secret-id': secret.id, 'aria-label': `${secret.title}. ${state}.` },
      },
      el('span', { class: 'sec-obj__art', attrs: { 'aria-hidden': 'true' } }, svgToElement(objectSvg(objectGrid(secret.kind, found), OBJECT_PX[secret.kind], 'sec-pixel'))),
      found ? el('span', { class: 'sec-obj__badge', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, 14, PALETTE, 'sec-pixel'))) : null,
      el('span', { class: 'sec-obj__label', text: secret.title, attrs: { 'aria-hidden': 'true' } }),
    );
    place(button, spot);
    button.style.setProperty('--d', `${(index * 0.43) % 2.6}s`);
    button.style.setProperty('--enter', `${0.1 + index * 0.08}s`);
    button.addEventListener('click', () => deps.onOpen(secret.id));
    objects.set(secret.id, button);
    stage.append(button);
  });
  stage.append(whisper);

  // Com todos os seis encontrados, a caixinha final ganha um brilho (mas ela sempre esteve disponível).
  const mainIds = deps.secrets.map((secret) => secret.id);
  if (store.countOf(mainIds) === mainIds.length && !store.isFound(deps.last.id)) objects.get(deps.last.id)?.classList.add('is-calling');

  /* ---------------------------------- Contagem ---------------------------------- */
  const hiddenIds = deps.hidden.map((item) => item.id);
  const hiddenText = (): string => COPY.hiddenFound(store.countOf(hiddenIds));
  const hiddenCount = el('span', { class: 'sec-hiddencount', text: hiddenText() });
  hiddenCount.hidden = store.countOf(hiddenIds) === 0;
  const progress = el('p', { class: 'sec-progress', attrs: { 'aria-live': 'polite' } }, el('span', { text: COPY.progress(store.countOf(mainIds), mainIds.length) }), hiddenCount);

  const element = el(
    'section',
    { class: 'sec-home' },
    el(
      'header',
      { class: 'sec-header' },
      el('div', {}, el('h2', { class: 'sec-title', text: COPY.title }), el('p', { class: 'sec-subtitle', text: COPY.subtitle })),
      PROVISIONAL ? el('span', { class: 'sec-provisional', text: COPY.provisional, attrs: { title: COPY.provisionalHint } }) : null,
    ),
    intro,
    stage,
    progress,
  );

  return {
    element,
    focusSecret: (id) => objects.get(id)?.focus(),
    destroy: () => {
      window.clearTimeout(whisperTimer);
    },
  };
}
