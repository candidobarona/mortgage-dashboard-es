import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { ExtraCosts, MortgageInput, Scenario } from './types/mortgage';
import { calculateMortgage, validateMortgageInput } from './engine/mortgageCalculator';
import { DEFAULT_INPUT } from './defaults';
import { loadFromStorage, saveToStorage, clearStorage } from './utils/storage';
import { buildShareUrl, readInputFromUrl } from './utils/url';
import { buildScenario } from './utils/scenario';

import { MortgageForm } from './components/MortgageForm';
import { ResultsCards } from './components/ResultsCards';
import { AmortizationTable } from './components/AmortizationTable';
import { ExtraCostsPanel } from './components/ExtraCosts';
import { EarlyRepaymentPanel } from './components/EarlyRepaymentPanel';
import { EducationSection } from './components/EducationSection';
import { Disclaimer } from './components/Disclaimer';
import { SensitivityNote } from './components/SensitivityNote';

// Los componentes que dependen de Recharts se cargan de forma diferida (code-splitting)
// para mantener el bundle inicial ligero: el motor de cálculo y el formulario son
// interactivos de inmediato, y los gráficos se cargan en segundo plano.
const BalanceChart = lazy(() => import('./components/BalanceChart').then((m) => ({ default: m.BalanceChart })));
const PaymentCompositionChart = lazy(() =>
  import('./components/PaymentCompositionChart').then((m) => ({ default: m.PaymentCompositionChart }))
);
const ComparisonPanel = lazy(() => import('./components/ComparisonPanel').then((m) => ({ default: m.ComparisonPanel })));

function ChartFallback() {
  return (
    <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-faint)', fontSize: 13 }}>
      Cargando gráfico…
    </div>
  );
}

function loadInitialInput(): MortgageInput {
  const fromUrl = readInputFromUrl();
  if (fromUrl) return fromUrl;
  const fromStorage = loadFromStorage<MortgageInput>();
  if (fromStorage) return fromStorage;
  return DEFAULT_INPUT;
}

export default function App() {
  const [input, setInput] = useState<MortgageInput>(loadInitialInput);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  useEffect(() => {
    saveToStorage(input);
  }, [input]);

  const errors = useMemo(() => validateMortgageInput(input), [input]);
  const result = useMemo(() => {
    if (errors.length > 0) return null;
    try {
      return calculateMortgage(input);
    } catch {
      return null;
    }
  }, [input, errors]);

  function handleReset() {
    clearStorage();
    setInput(DEFAULT_INPUT);
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState({}, '', url.toString());
  }

  async function handleShare() {
    const url = buildShareUrl(input);
    try {
      await navigator.clipboard.writeText(url);
      setShareMessage('Enlace copiado al portapapeles');
    } catch {
      setShareMessage(url);
    }
    window.setTimeout(() => setShareMessage(null), 4000);
  }

  function handleExtraCostsChange(costs: ExtraCosts) {
    setInput((prev) => ({ ...prev, extraCosts: costs }));
  }

  return (
    <div className="app-shell">
      <a href="#contenido" className="skip-link">
        Ir al contenido principal
      </a>
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <h1>Simulador de Hipotecas España</h1>
            <p>Fija · Variable · Mixta — sistema francés y alemán</p>
          </div>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-sm" onClick={handleShare}>
            Compartir simulación
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={handleReset}>
            Restablecer
          </button>
        </div>
      </header>

      {shareMessage && (
        <div className="callout neutral" role="status" style={{ marginBottom: 16, wordBreak: 'break-all' }}>
          {shareMessage}
        </div>
      )}

      <main id="contenido" className="layout-grid">
        <div className="col-form">
          <MortgageForm input={input} onChange={setInput} errors={errors} />
        </div>

        <div className="main-col">
          {result ? (
            <>
              <ResultsCards result={result} />

              {input.type !== 'fija' && <SensitivityNote input={input} />}

              <section className="card" aria-labelledby="evolucion-title">
                <div className="card-header">
                  <h2 id="evolucion-title">Evolución del préstamo</h2>
                </div>
                <Suspense fallback={<ChartFallback />}>
                  <BalanceChart rows={result.rows} />
                </Suspense>
              </section>

              <section className="card" aria-labelledby="composicion-title">
                <div className="card-header">
                  <h2 id="composicion-title">Composición de la cuota a lo largo del tiempo</h2>
                </div>
                <Suspense fallback={<ChartFallback />}>
                  <PaymentCompositionChart annualSummary={result.annualSummary} />
                </Suspense>
              </section>

              <AmortizationTable result={result} />

              <ExtraCostsPanel
                costs={input.extraCosts ?? { openingFeePct: 0, appraisal: 0, otherInitial: 0, linkedProductsAnnual: 0, insuranceAnnual: 0 }}
                principal={input.principal}
                initialCosts={result.initialCosts}
                annualRecurringCosts={result.annualRecurringCosts}
                onChange={handleExtraCostsChange}
              />

              <EarlyRepaymentPanel
                repayments={input.earlyRepayments ?? []}
                termYears={input.termYears}
                result={result}
                onChange={(r) => setInput((prev) => ({ ...prev, earlyRepayments: r }))}
              />

              <Suspense fallback={<ChartFallback />}>
                <ComparisonPanel
                  scenarios={scenarios}
                  currentInput={input}
                  onAdd={(name) => setScenarios((prev) => [...prev, buildScenario(name, input, prev.length)])}
                  onRemove={(id) => setScenarios((prev) => prev.filter((s) => s.id !== id))}
                />
              </Suspense>

              <EducationSection />
            </>
          ) : (
            <div className="card">
              <div className="card-header">
                <h2>Revisa los datos de tu hipoteca</h2>
              </div>
              <p>Corrige los errores señalados en el panel de la izquierda para ver la simulación.</p>
            </div>
          )}
        </div>
      </main>

      <Disclaimer />

      <footer className="app-footer">
        Herramienta de código abierto. Los cálculos se ejecutan en tu navegador; no se envían
        datos a ningún servidor.
      </footer>
    </div>
  );
}
