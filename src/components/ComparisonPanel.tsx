import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { MortgageInput, Scenario } from '../types/mortgage';
import { calculateMortgage } from '../engine/mortgageCalculator';
import { formatCurrency } from '../utils/format';


function balanceAtMonth(result: ReturnType<typeof calculateMortgage>, month: number): number {
  const row = result.rows.find((r) => r.index === month);
  if (row) return row.balance;
  return result.rows.length < month ? 0 : result.rows[result.rows.length - 1]?.balance ?? 0;
}

function describeInput(input: MortgageInput): string {
  if (input.type === 'fija') return `Fija ${input.fixed?.tin.toFixed(2)}%`;
  if (input.type === 'variable') {
    return `Variable Euríbor + ${input.variable?.spread.toFixed(2)}%`;
  }
  return `Mixta ${input.mixed?.fixedTin.toFixed(2)}% (${input.mixed?.fixedYears}a) + Euríbor +${input.mixed?.spread.toFixed(2)}%`;
}

export function ComparisonPanel({
  scenarios,
  currentInput,
  onAdd,
  onRemove,
}: {
  scenarios: Scenario[];
  currentInput: MortgageInput;
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
}) {
  const [name, setName] = useState('');

  const computed = useMemo(
    () =>
      scenarios.map((s) => ({
        scenario: s,
        result: calculateMortgage(s.input),
      })),
    [scenarios]
  );

  const chartData = useMemo(
    () =>
      computed.map(({ scenario, result }) => ({
        name: scenario.name,
        cuota: result.initialPayment,
        intereses: result.totalInterest,
        color: scenario.color,
      })),
    [computed]
  );

  function handleAdd() {
    onAdd(name.trim() || `Hipoteca ${scenarios.length + 1}`);
    setName('');
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>Comparar escenarios</h2>
      </div>
      <p className="card-sub">
        Guarda la simulación actual como un escenario y compárala con otras alternativas (fija,
        variable, mixta…).
      </p>

      <div className="amount-input-row" style={{ marginBottom: 14 }}>
        <input
          type="text"
          placeholder={`Nombre del escenario (ej. "${describeInput(currentInput)}")`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{
            flex: 1,
            padding: '9px 10px',
            border: '1px solid var(--border-strong)',
            borderRadius: 6,
            fontFamily: 'var(--font-body)',
            fontSize: 13,
          }}
        />
        <button type="button" className="btn btn-primary" onClick={handleAdd} disabled={scenarios.length >= 5}>
          Guardar simulación actual
        </button>
      </div>

      {scenarios.length === 0 && (
        <p className="field-hint">Aún no has guardado ningún escenario para comparar.</p>
      )}

      {scenarios.length > 0 && (
        <div className="scenario-list" style={{ marginBottom: 18 }}>
          {scenarios.map((s) => (
            <div className="scenario-row" key={s.id}>
              <span className="scenario-color-dot" style={{ background: s.color }} />
              <span>
                <strong>{s.name}</strong>
                <br />
                <span className="field-hint">{describeInput(s.input)}</span>
              </span>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => onRemove(s.id)}>
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      {computed.length >= 2 && (
        <>
          <div className="table-scroll" style={{ maxHeight: 'none', marginBottom: 18 }}>
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Escenario</th>
                  <th>Cuota inicial</th>
                  <th>Cuota máx.</th>
                  <th>Total intereses</th>
                  <th>Total pagado</th>
                  <th>Pendiente 5a</th>
                  <th>Pendiente 10a</th>
                </tr>
              </thead>
              <tbody>
                {computed.map(({ scenario, result }) => (
                  <tr key={scenario.id}>
                    <td>
                      <span className="scenario-color-dot" style={{ background: scenario.color, marginRight: 6 }} />
                      {scenario.name}
                    </td>
                    <td>{formatCurrency(result.initialPayment, true)}</td>
                    <td>{formatCurrency(result.maxPayment, true)}</td>
                    <td>{formatCurrency(result.totalInterest)}</td>
                    <td>{formatCurrency(result.totalPaid)}</td>
                    <td>{formatCurrency(balanceAtMonth(result, 60))}</td>
                    <td>{formatCurrency(balanceAtMonth(result, 120))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div role="img" aria-label="Gráfico comparativo de cuota inicial e intereses totales de cada escenario guardado.">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--ink-faint)' }} tickLine={false} />
                <YAxis
                  tickFormatter={(v: number) => formatCurrency(v)}
                  tick={{ fontSize: 11, fill: 'var(--ink-faint)' }}
                  axisLine={false}
                  tickLine={false}
                  width={72}
                />
                <Tooltip formatter={(v: number) => formatCurrency(v, true)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="cuota" name="Cuota inicial" fill="var(--brand)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="intereses" name="Total intereses" fill="var(--interes)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}


