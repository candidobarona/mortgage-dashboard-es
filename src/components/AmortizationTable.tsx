import { useMemo, useState } from 'react';
import type { AnnualSummaryRow, MortgageResult, PaymentRow } from '../types/mortgage';
import { formatCurrency, formatDate, formatPercent } from '../utils/format';
import { exportAmortizationCsv } from '../utils/csv';

type ViewMode = 'mensual' | 'anual';

type MonthlySortKey = 'index' | 'payment' | 'interest' | 'principalPaid' | 'balance';
type AnnualSortKey = 'year' | 'totalPayment' | 'totalInterest' | 'totalPrincipal' | 'endBalance';

export function AmortizationTable({ result }: { result: MortgageResult }) {
  const [view, setView] = useState<ViewMode>('mensual');
  const [search, setSearch] = useState('');
  const [monthlySort, setMonthlySort] = useState<{ key: MonthlySortKey; dir: 1 | -1 }>({ key: 'index', dir: 1 });
  const [annualSort, setAnnualSort] = useState<{ key: AnnualSortKey; dir: 1 | -1 }>({ key: 'year', dir: 1 });

  const filteredMonthly = useMemo(() => {
    let rows = result.rows;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          String(r.index).includes(q) ||
          String(r.mortgageYear).includes(q) ||
          formatDate(r.date).toLowerCase().includes(q)
      );
    }
    const sorted = [...rows].sort((a, b) => (a[monthlySort.key] - b[monthlySort.key]) * monthlySort.dir);
    return sorted;
  }, [result.rows, search, monthlySort]);

  const filteredAnnual = useMemo(() => {
    let rows = result.annualSummary;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter((r) => String(r.year).includes(q));
    }
    const sorted = [...rows].sort((a, b) => (a[annualSort.key] - b[annualSort.key]) * annualSort.dir);
    return sorted;
  }, [result.annualSummary, search, annualSort]);

  function toggleMonthlySort(key: MonthlySortKey) {
    setMonthlySort((prev) => (prev.key === key ? { key, dir: prev.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }
  function toggleAnnualSort(key: AnnualSortKey) {
    setAnnualSort((prev) => (prev.key === key ? { key, dir: prev.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }

  return (
    <div className="card">
      <div className="section-title-row" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 16 }}>Cuadro de amortización</h2>
        <div className="pill-toggle" role="tablist" aria-label="Vista de la tabla">
          <button type="button" aria-pressed={view === 'mensual'} onClick={() => setView('mensual')}>
            Mensual
          </button>
          <button type="button" aria-pressed={view === 'anual'} onClick={() => setView('anual')}>
            Anual
          </button>
        </div>
      </div>

      <div className="table-toolbar">
        <input
          type="text"
          placeholder="Buscar por nº de cuota, año o fecha…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: '1 1 220px',
            padding: '8px 10px',
            border: '1px solid var(--border-strong)',
            borderRadius: 6,
            fontSize: 13,
          }}
          aria-label="Buscar en el cuadro de amortización"
        />
        <button type="button" className="btn btn-sm" onClick={() => exportAmortizationCsv(result.rows)}>
          Exportar CSV
        </button>
      </div>

      {view === 'mensual' ? (
        <MonthlyTable rows={filteredMonthly} sort={monthlySort} onSort={toggleMonthlySort} result={result} />
      ) : (
        <AnnualTable rows={filteredAnnual} sort={annualSort} onSort={toggleAnnualSort} result={result} />
      )}
    </div>
  );
}

function SortHeader<K extends string>({
  label,
  sortKey,
  current,
  onSort,
}: {
  label: string;
  sortKey: K;
  current: { key: K; dir: 1 | -1 };
  onSort: (k: K) => void;
}) {
  const active = current.key === sortKey;
  return (
    <th
      onClick={() => onSort(sortKey)}
      aria-sort={active ? (current.dir === 1 ? 'ascending' : 'descending') : 'none'}
      scope="col"
    >
      {label}
      {active ? (current.dir === 1 ? ' ▲' : ' ▼') : ''}
    </th>
  );
}

function MonthlyTable({
  rows,
  sort,
  onSort,
  result,
}: {
  rows: PaymentRow[];
  sort: { key: MonthlySortKey; dir: 1 | -1 };
  onSort: (k: MonthlySortKey) => void;
  result: MortgageResult;
}) {
  return (
    <div className="table-scroll">
      <table className="amort-table">
        <thead>
          <tr>
            <SortHeader label="Nº cuota" sortKey="index" current={sort} onSort={onSort} />
            <th scope="col">Fecha</th>
            <SortHeader label="Cuota" sortKey="payment" current={sort} onSort={onSort} />
            <SortHeader label="Intereses" sortKey="interest" current={sort} onSort={onSort} />
            <SortHeader label="Capital" sortKey="principalPaid" current={sort} onSort={onSort} />
            <th scope="col">Amort. anticip.</th>
            <SortHeader label="Pendiente" sortKey="balance" current={sort} onSort={onSort} />
            <th scope="col">Tipo</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.index}>
              <td>{r.index}</td>
              <td>{formatDate(r.date)}</td>
              <td className="num">{formatCurrency(r.payment, true)}</td>
              <td className="num">{formatCurrency(r.interest, true)}</td>
              <td className="num">{formatCurrency(r.principalPaid, true)}</td>
              <td className="num">{r.extraRepayment ? formatCurrency(r.extraRepayment, true) : '—'}</td>
              <td className="num">{formatCurrency(r.balance)}</td>
              <td className="num">{formatPercent(r.appliedRate, 2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="table-foot-total">
            <td colSpan={2}>Total</td>
            <td className="num">{formatCurrency(result.totalPaid)}</td>
            <td className="num">{formatCurrency(result.totalInterest)}</td>
            <td className="num">{formatCurrency(result.totalPrincipal)}</td>
            <td />
            <td />
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function AnnualTable({
  rows,
  sort,
  onSort,
  result,
}: {
  rows: AnnualSummaryRow[];
  sort: { key: AnnualSortKey; dir: 1 | -1 };
  onSort: (k: AnnualSortKey) => void;
  result: MortgageResult;
}) {
  return (
    <div className="table-scroll">
      <table className="amort-table">
        <thead>
          <tr>
            <SortHeader label="Año" sortKey="year" current={sort} onSort={onSort} />
            <th scope="col" aria-hidden="true" />
            <SortHeader label="Total pagado" sortKey="totalPayment" current={sort} onSort={onSort} />
            <SortHeader label="Intereses" sortKey="totalInterest" current={sort} onSort={onSort} />
            <SortHeader label="Capital" sortKey="totalPrincipal" current={sort} onSort={onSort} />
            <SortHeader label="Pendiente a fin de año" sortKey="endBalance" current={sort} onSort={onSort} />
            <th scope="col">Tipo medio</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.year}>
              <td>Año {r.year}</td>
              <td />
              <td className="num">{formatCurrency(r.totalPayment)}</td>
              <td className="num">{formatCurrency(r.totalInterest)}</td>
              <td className="num">{formatCurrency(r.totalPrincipal)}</td>
              <td className="num">{formatCurrency(r.endBalance)}</td>
              <td className="num">{formatPercent(r.avgRate, 2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="table-foot-total">
            <td colSpan={2}>Total</td>
            <td className="num">{formatCurrency(result.totalPaid)}</td>
            <td className="num">{formatCurrency(result.totalInterest)}</td>
            <td className="num">{formatCurrency(result.totalPrincipal)}</td>
            <td />
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
