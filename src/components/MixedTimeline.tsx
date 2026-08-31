import { formatPercent } from '../utils/format';

export function MixedTimeline({
  fixedYears,
  termYears,
  fixedTin,
  euriborInitial,
  spread,
}: {
  fixedYears: number;
  termYears: number;
  fixedTin: number;
  euriborInitial: number;
  spread: number;
}) {
  const variableYears = Math.max(termYears - fixedYears, 0);
  const fixedPct = termYears > 0 ? (fixedYears / termYears) * 100 : 50;
  const variablePct = 100 - fixedPct;
  const appliedVariable = euriborInitial + spread;

  return (
    <div role="img" aria-label={`Fase fija de ${fixedYears} años al ${fixedTin}% seguida de una fase variable de ${variableYears} años a euríbor más ${spread} puntos`}>
      <div className="mixed-timeline">
        <div className="mixed-phase fixed" style={{ flexGrow: fixedPct }}>
          <div className="mixed-phase-label">Fase 1 · Fijo</div>
          <div className="mixed-phase-rate">{formatPercent(fixedTin)}</div>
          <div className="mixed-phase-years">
            Año 1 – Año {fixedYears}
          </div>
        </div>
        <div className="mixed-phase variable" style={{ flexGrow: variablePct }}>
          <div className="mixed-phase-label">Fase 2 · Variable</div>
          <div className="mixed-phase-rate">≈ {formatPercent(appliedVariable)}</div>
          <div className="mixed-phase-years">
            Año {fixedYears + 1} – Año {termYears} · Euríbor + {formatPercent(spread)}
          </div>
        </div>
      </div>
      <div className="callout">
        <strong style={{ flexShrink: 0 }}>⚠</strong>
        <span>
          La cuota a partir del período variable depende de la evolución futura del euríbor. El
          {' '}{formatPercent(appliedVariable)} mostrado es una simulación con el euríbor actual, no una
          predicción.
        </span>
      </div>
    </div>
  );
}
