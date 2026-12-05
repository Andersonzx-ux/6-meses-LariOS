import { el, svgToElement } from '../../utils/dom';
import { formatLongDate, formatTime, startClock } from '../../utils/clock';
import { icon } from '../Icons/icons';

/** Cartão de relógio exibido apenas na tela inicial do celular. */
export function createHomeWidget(): { element: HTMLElement; stop: () => void } {
  const time = el('time', { class: 'home-widget__time' });
  const date = el('p', { class: 'home-widget__date' });
  const element = el(
    'section',
    { class: 'home-widget', attrs: { 'aria-label': 'Relógio' } },
    el('span', { class: 'home-widget__heart' }, svgToElement(icon('heart', 32))),
    el('div', { class: 'home-widget__text' }, time, date),
  );
  const stop = startClock((now) => {
    time.textContent = formatTime(now);
    time.dateTime = now.toISOString();
    date.textContent = formatLongDate(now);
  });
  return { element, stop };
}
