// Dates, weights and safe text.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const day = (d, year) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(year && { year: 'numeric' }) });
export const shortDay = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const month = d => new Date(d).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
export const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] ?? '';
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// Hevy always answers in kilograms. People see the unit they use in Hevy.
const LB = 0.45359237;
export const inUnit = (kg, unit) => kg == null ? null : +(unit === 'lbs' ? kg / LB : kg).toFixed(1);
export const lighter = (kg, unit) => { if (kg == null) return ''; const step = unit === 'lbs' ? 5 : 2.5; return Math.max(step, Math.round(inUnit(kg, unit) * .8 / step) * step); };

export function span(from, to) {
  const days = Math.round((to - from) / 864e5);
  return days < 14 ? plural(Math.max(1, days), 'day') : days < 60 ? plural(Math.round(days / 7), 'week') : days < 700 ? plural(Math.round(days / 30.4), 'month') : plural(Math.round(days / 365), 'year');
}
