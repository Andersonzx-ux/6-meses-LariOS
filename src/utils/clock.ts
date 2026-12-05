const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const longDateFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export const formatTime = (date: Date) => timeFormat.format(date);
export const formatDate = (date: Date) => dateFormat.format(date);
export const formatLongDate = (date: Date) => longDateFormat.format(date);

/** Chama `tick` agora e a cada virada de minuto. Retorna a função de parada. */
export function startClock(tick: (now: Date) => void): () => void {
  let timer: number | undefined;
  const run = () => {
    const now = new Date();
    tick(now);
    const untilNextMinute = 60_000 - (now.getSeconds() * 1000 + now.getMilliseconds());
    timer = window.setTimeout(run, untilNextMinute + 50);
  };
  run();
  return () => window.clearTimeout(timer);
}
