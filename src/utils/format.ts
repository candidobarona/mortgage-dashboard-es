const currencyFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});

const currencyFormatterDecimals = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const monthYearFormatter = new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric' });

export function formatCurrency(value: number, decimals = false): string {
  if (!Number.isFinite(value)) return '—';
  return decimals ? currencyFormatterDecimals.format(value) : currencyFormatter.format(value);
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return numberFormatter.format(value);
}

export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return `${value.toLocaleString('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} %`;
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return dateFormatter.format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatMonthYear(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return monthYearFormatter.format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatMonthsAsYears(months: number): string {
  const years = Math.floor(months / 12);
  const rem = months % 12;
  if (rem === 0) return `${years} ${years === 1 ? 'año' : 'años'}`;
  return `${years} a ${rem} m`;
}
