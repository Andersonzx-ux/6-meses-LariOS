import { el, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

export const SYSTEM_PHRASE = 'Um sistema feito de momentos, memórias e amor.';

const BLOCKS = 20;
const STATUS_STEPS: Array<{ from: number; text: string }> = [
  { from: 0, text: 'Iniciando o núcleo…' },
  { from: 0.3, text: 'Preparando a área de trabalho…' },
  { from: 0.6, text: 'Reunindo as memórias…' },
  { from: 0.9, text: 'Tudo pronto.' },
];

export interface BootOptions {
  /** Duração total aproximada, em ms. */
  duration: number;
  /** Sem animações: usado com "reduzir movimento". */
  reduceMotion: boolean;
}

/** Tela de inicialização. `run` resolve quando a transição termina. */
export class BootScreen {
  private readonly element: HTMLElement;
  private readonly blocks: HTMLElement[] = [];
  private readonly status: HTMLElement;
  private readonly bar: HTMLElement;

  constructor() {
    this.status = el('p', { class: 'boot__status', text: STATUS_STEPS[0]!.text });
    for (let i = 0; i < BLOCKS; i++) this.blocks.push(el('span', { class: 'boot__block' }));
    this.bar = el(
      'div',
      {
        class: 'boot__bar',
        attrs: {
          role: 'progressbar',
          'aria-label': 'Iniciando o LariOS',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': '0',
        },
      },
      ...this.blocks,
    );

    this.element = el(
      'div',
      { class: 'boot', attrs: { role: 'status', 'aria-live': 'polite' } },
      el('div', { class: 'boot__stars', attrs: { 'aria-hidden': 'true' } }),
      el(
        'div',
        { class: 'boot__center' },
        el('div', { class: 'boot__logo' }, svgToElement(icon('heart', 96))),
        el('h1', { class: 'boot__title', text: 'LariOS' }),
        el('p', { class: 'boot__edition', text: 'Anniversary Edition' }),
        this.bar,
        this.status,
      ),
      el('p', { class: 'boot__phrase', text: SYSTEM_PHRASE }),
      el('p', { class: 'boot__skip', text: 'Toque ou pressione uma tecla para pular', attrs: { 'aria-hidden': 'true' } }),
    );
  }

  async run(parent: HTMLElement, options: BootOptions): Promise<void> {
    this.element.classList.toggle('is-static', options.reduceMotion);
    parent.append(this.element);

    let skipped = false;
    let wake: (() => void) | null = null;
    const skip = () => {
      skipped = true;
      wake?.();
    };
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, ms);
        wake = () => {
          window.clearTimeout(timer);
          resolve();
        };
      });
    this.element.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);

    // Pequena pausa para a animação de entrada aparecer.
    await sleep(options.reduceMotion ? 0 : 350);
    const stepTime = Math.max(10, (options.duration - 350) / BLOCKS);
    for (let i = 1; i <= BLOCKS && !skipped; i++) {
      this.setProgress(i / BLOCKS);
      // Ritmo irregular, como um carregamento de verdade.
      await sleep(stepTime * (i % 5 === 0 ? 1.8 : 0.8));
    }
    this.setProgress(1);

    window.removeEventListener('keydown', skip);
    this.element.removeEventListener('pointerdown', skip);

    this.element.classList.add('is-leaving');
    await new Promise<void>((resolve) => window.setTimeout(resolve, options.reduceMotion ? 0 : 520));
    this.element.remove();
    this.element.classList.remove('is-leaving');
  }

  private setProgress(value: number): void {
    const filled = Math.round(value * BLOCKS);
    this.blocks.forEach((block, index) => block.classList.toggle('is-on', index < filled));
    this.bar.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    const step = [...STATUS_STEPS].reverse().find((item) => value >= item.from);
    if (step && this.status.textContent !== step.text) this.status.textContent = step.text;
  }
}
