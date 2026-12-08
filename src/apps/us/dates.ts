/** Datas no formato AAAA-MM-DD, sem depender de fuso horário. */

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const;

const RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Separa e valida uma data AAAA-MM-DD (rejeita 30 de fevereiro e afins). */
export function parseDate(iso: string | undefined): { year: number; month: number; day: number } | null {
  const match = iso ? RE.exec(iso) : null;
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(year, month - 1, day, 12);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) return null;
  return { year, month, day };
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** Soma meses mantendo o dia (e usa o último dia do mês quando ele não existe). */
export function addMonths(iso: string, months: number): string | undefined {
  const parsed = parseDate(iso);
  if (!parsed) return undefined;
  const total = parsed.year * 12 + (parsed.month - 1) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const last = new Date(year, month, 0).getDate();
  return `${year}-${pad(month)}-${pad(Math.min(parsed.day, last))}`;
}

/** "2026-12-12" vira "12 de dezembro de 2026". */
export function formatLong(iso: string | undefined): string {
  const parsed = parseDate(iso);
  if (!parsed) return '';
  return `${parsed.day} de ${MONTHS[parsed.month - 1]} de ${parsed.year}`;
}

/** "2026-12-12" vira "12/12/2026". */
export function formatShort(iso: string | undefined): string {
  const parsed = parseDate(iso);
  return parsed ? `${pad(parsed.day)}/${pad(parsed.month)}/${parsed.year}` : '';
}
