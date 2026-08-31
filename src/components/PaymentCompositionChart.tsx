import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { AnnualSummaryRow } from '../types/mortgage';
import { formatCurrency } from '../utils/format';

export function PaymentCompositionChart({ annualSummary }: { annualSummary: AnnualSummaryRow[] }) {
  return (
    <div>
      <div
        role="img"
        aria-label="Gráfico de barras apiladas que muestra, año a año, qué parte de lo pagado corresponde a capital y qué parte a intereses. Al principio predominan los intereses; con el tiempo predomina el capital."
      >
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={annualSummary} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="year"
              tickFormatter={(v: number) => `Año ${v}`}
              tick={{ fontSize: 11, fill: 'var(--ink-faint)' }}
              axisLine={{ stroke: 'var(--border-strong)' }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={(v: number) => formatCurrency(v)}
              tick={{ fontSize: 11, fill: 'var(--ink-faint)' }}
              axisLine={false}
              tickLine={false}
              width={72}
            />
            <Tooltip content={<CompositionTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="totalPrincipal" name="Capital" stackId="a" fill="var(--capital)" radius={[0, 0, 0, 0]} />
            <Bar dataKey="totalInterest" name="Intereses" stackId="a" fill="var(--interes)" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="field-hint">
        Al principio de la hipoteca, la mayor parte de la cuota son intereses. Con el tiempo, esa
        proporción se invierte y cada vez amortizas más capital.
      </p>
    </div>
  );
}

function CompositionTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null;
  const capital = payload.find((p: any) => p.dataKey === 'totalPrincipal')?.value ?? 0;
  const interes = payload.find((p: any) => p.dataKey === 'totalInterest')?.value ?? 0;
  const total = capital + interes;
  const pctInteres = total > 0 ? (interes / total) * 100 : 0;
  return (
    <div className="chart-tooltip">
      <div className="tt-title">Año {label}</div>
      <div className="tt-row">
        <span>Capital</span>
        <span className="num">{formatCurrency(capital)}</span>
      </div>
      <div className="tt-row">
        <span>Intereses</span>
        <span className="num">{formatCurrency(interes)}</span>
      </div>
      <div className="tt-row">
        <span>% intereses</span>
        <span className="num">{pctInteres.toFixed(1)} %</span>
      </div>
    </div>
  );
}
