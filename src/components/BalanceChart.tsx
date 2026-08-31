import { useMemo } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { PaymentRow } from '../types/mortgage';
import { formatCurrency, formatMonthYear } from '../utils/format';

export function BalanceChart({ rows }: { rows: PaymentRow[] }) {
  const data = useMemo(
    () =>
      rows.map((r) => ({
        index: r.index,
        year: r.mortgageYear,
        date: r.date,
        balance: r.balance,
        cumulativePrincipal: r.cumulativePrincipal,
        cumulativeInterest: r.cumulativeInterest,
        payment: r.payment,
        interest: r.interest,
        principalPaid: r.principalPaid,
      })),
    [rows]
  );

  const tickIndices = useMemo(() => {
    const totalYears = Math.ceil(rows.length / 12);
    const step = totalYears > 20 ? 5 : totalYears > 10 ? 2 : 1;
    const ticks: number[] = [];
    for (let y = step; y <= totalYears; y += step) {
      const idx = y * 12 - 1;
      if (idx < rows.length) ticks.push(rows[idx].index);
    }
    return ticks;
  }, [rows]);

  return (
    <div>
      <div
        role="img"
        aria-label="Gráfico de evolución del préstamo: capital pendiente descendente y capital e intereses acumulados crecientes a lo largo de los años."
      >
        <ResponsiveContainer width="100%" height={340}>
          <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="index"
              ticks={tickIndices}
              tickFormatter={(v: number) => `${Math.ceil(v / 12)}a`}
              tick={{ fontSize: 11, fill: 'var(--ink-faint)' }}
              axisLine={{ stroke: 'var(--border-strong)' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrency(v)}
              tick={{ fontSize: 11, fill: 'var(--ink-faint)' }}
              axisLine={false}
              tickLine={false}
              width={72}
            />
            <Tooltip content={<BalanceTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value: string) => <span style={{ color: 'var(--ink-soft)' }}>{value}</span>}
            />
            <Area
              type="monotone"
              dataKey="cumulativePrincipal"
              name="Capital amortizado (acum.)"
              stackId="1"
              stroke="var(--capital)"
              fill="var(--capital)"
              fillOpacity={0.25}
            />
            <Area
              type="monotone"
              dataKey="cumulativeInterest"
              name="Intereses pagados (acum.)"
              stackId="1"
              stroke="var(--interes)"
              fill="var(--interes)"
              fillOpacity={0.35}
            />
            <Line
              type="monotone"
              dataKey="balance"
              name="Capital pendiente"
              stroke="var(--brand-strong)"
              strokeWidth={2.25}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="legend-row">
        <span>
          <span className="legend-dot" style={{ background: 'var(--brand-strong)' }} /> Capital pendiente
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--capital)' }} /> Capital amortizado acumulado
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--interes)' }} /> Intereses pagados acumulados
        </span>
      </div>
    </div>
  );
}

function BalanceTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  return (
    <div className="chart-tooltip">
      <div className="tt-title">
        Año {d.year} · {formatMonthYear(d.date)} · cuota nº{d.index}
      </div>
      <div className="tt-row">
        <span>Cuota</span>
        <span className="num">{formatCurrency(d.payment, true)}</span>
      </div>
      <div className="tt-row">
        <span>Capital amortizado (mes)</span>
        <span className="num">{formatCurrency(d.principalPaid, true)}</span>
      </div>
      <div className="tt-row">
        <span>Intereses (mes)</span>
        <span className="num">{formatCurrency(d.interest, true)}</span>
      </div>
      <div className="tt-row">
        <span>Capital pendiente</span>
        <span className="num">{formatCurrency(d.balance)}</span>
      </div>
      <div className="tt-row">
        <span>Intereses acumulados</span>
        <span className="num">{formatCurrency(d.cumulativeInterest)}</span>
      </div>
    </div>
  );
}
