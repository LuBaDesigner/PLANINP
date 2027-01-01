/**
 * Utilitários de manipulação de data para o Planejamento DK
 */

export function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatBrazilianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [, month, day] = parts;
  return `${day}/${month}`;
}

const WEEKDAYS_PT = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const SHORT_WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function getDayOfWeekName(dateStr: string): string {
  const d = parseDate(dateStr);
  return WEEKDAYS_PT[d.getDay()] || '';
}

export function getShortDayOfWeek(dateStr: string): string {
  const d = parseDate(dateStr);
  return SHORT_WEEKDAYS_PT[d.getDay()] || '';
}

export function isWeekend(dateStr: string): boolean {
  const d = parseDate(dateStr);
  const day = d.getDay();
  return day === 0 || day === 6;
}

export function addDays(dateStr: string, count: number): string {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + count);
  return formatDateStr(d);
}

export function diffDays(dateA: string, dateB: string): number {
  const dA = parseDate(dateA);
  const dB = parseDate(dateB);
  const diffTime = dA.getTime() - dB.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

export function generate60DaysWindow(startDateStr: string): string[] {
  const days: string[] = [];
  for (let i = 0; i < 60; i++) {
    days.push(addDays(startDateStr, i));
  }
  return days;
}

export function getTodayStr(): string {
  // Use today's local date or current workspace date: 2026-09-13
  const now = new Date();
  // If system date is near 2026, use real now, otherwise default to 2026-09-13
  if (now.getFullYear() >= 2026) {
    return formatDateStr(now);
  }
  return '2026-09-13';
}
