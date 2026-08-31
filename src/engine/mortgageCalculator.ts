// ---------------------------------------------------------------------------
// Motor financiero del simulador hipotecario.
// Lógica pura, sin dependencias de React ni del DOM, para poder testearla
// de forma aislada (ver mortgageCalculator.test.ts).
// ---------------------------------------------------------------------------
import type {
  AmortizationSystem,
  AnnualSummaryRow,
  EarlyRepayment,
  EuriborScenario,
  ExtraCosts,
  MortgageInput,
  MortgageResult,
  PaymentRow,
} from '../types/mortgage';
import { EMPTY_EXTRA_COSTS } from '../types/mortgage';

/** Evolución anual (puntos porcentuales por año) de los escenarios predefinidos de euríbor. */
const SCENARIO_DELTA_PER_YEAR: Record<'optimista' | 'central' | 'pesimista', number> = {
  optimista: -0.15,
  central: 0,
  pesimista: 0.15,
};

/**
 * Devuelve el euríbor estimado (en %) para un año concreto de la hipoteca (1 = primer año).
 * - optimista/central/pesimista: evolución lineal simple a partir del euríbor inicial, con
 *   suelo en 0% y techo en 6% (para evitar escenarios absurdos, no es una predicción real).
 * - personalizado: usa los puntos introducidos por el usuario; para años no definidos se
 *   mantiene el último valor conocido (carry-forward).
 */
export function getEuriborForYear(scenario: EuriborScenario, mortgageYear: number): number {
  if (scenario.type === 'personalizado') {
    const points = (scenario.points ?? []).slice().sort((a, b) => a.year - b.year);
    if (points.length === 0) return scenario.initialRate;
    let value = points[0].rate;
    for (const p of points) {
      if (p.year <= mortgageYear) value = p.rate;
      else break;
    }
    return value;
  }
  const delta = SCENARIO_DELTA_PER_YEAR[scenario.type];
  const raw = scenario.initialRate + delta * (mortgageYear - 1);
  return Math.min(6, Math.max(0, raw));
}

/** Calcula el tipo anual aplicado (en %) para un mes concreto (1-indexado) según la configuración. */
function getAnnualRateForMonth(input: MortgageInput, month: number): number {
  const mortgageYear = Math.ceil(month / 12);

  if (input.type === 'fija') {
    return input.fixed?.tin ?? 0;
  }

  if (input.type === 'variable') {
    const cfg = input.variable!;
    const reviewIndex = Math.floor((month - 1) / cfg.reviewFrequencyMonths);
    const reviewMonth = reviewIndex * cfg.reviewFrequencyMonths + 1;
    const reviewYear = Math.ceil(reviewMonth / 12);
    const euribor = getEuriborForYear(cfg.euriborScenario, reviewYear);
    return round4(euribor + cfg.spread);
  }

  // mixta
  const cfg = input.mixed!;
  const fixedMonths = cfg.fixedYears * 12;
  if (month <= fixedMonths) {
    return cfg.fixedTin;
  }
  const monthIntoVariable = month - fixedMonths; // 1-indexado dentro del tramo variable
  const reviewIndex = Math.floor((monthIntoVariable - 1) / cfg.reviewFrequencyMonths);
  const reviewMonthIntoVariable = reviewIndex * cfg.reviewFrequencyMonths + 1;
  const reviewYearIntoVariable = Math.ceil(reviewMonthIntoVariable / 12);
  const euribor = getEuriborForYear(cfg.euriborScenario, reviewYearIntoVariable);
  return round4(euribor + cfg.spread);
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

/** Cuota constante del sistema francés (fórmula de anualidad). */
export function frenchPayment(balance: number, annualRatePct: number, remainingMonths: number): number {
  if (remainingMonths <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (Math.abs(r) < 1e-12) return balance / remainingMonths;
  const factor = Math.pow(1 + r, remainingMonths);
  return (balance * (r * factor)) / (factor - 1);
}

function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + months, d));
  return date.toISOString().slice(0, 10);
}

function defaultStartDate(): string {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toISOString().slice(0, 10);
}

/** Valida la configuración de entrada. Devuelve la lista de errores (vacía si es válida). */
export function validateMortgageInput(input: MortgageInput): string[] {
  const errors: string[] = [];
  if (!input.principal || input.principal <= 0) errors.push('El importe del préstamo debe ser mayor que 0 €.');
  if (input.principal > 10_000_000) errors.push('El importe del préstamo no parece razonable (máx. 10.000.000 €).');
  if (!input.termYears || input.termYears < 1 || input.termYears > 40) {
    errors.push('El plazo debe estar entre 1 y 40 años.');
  }
  if (input.type === 'fija') {
    if (input.fixed == null || input.fixed.tin < 0 || input.fixed.tin > 15) {
      errors.push('El TIN de una hipoteca fija debe estar entre 0% y 15%.');
    }
  }
  if (input.type === 'variable') {
    if (input.variable == null) {
      errors.push('Faltan los datos del tramo variable.');
    } else {
      if (input.variable.spread < 0 || input.variable.spread > 10) {
        errors.push('El diferencial debe estar entre 0% y 10%.');
      }
      if (input.variable.euriborScenario.initialRate < -1 || input.variable.euriborScenario.initialRate > 10) {
        errors.push('El euríbor introducido no parece razonable (-1% a 10%).');
      }
    }
  }
  if (input.type === 'mixta') {
    if (input.mixed == null) {
      errors.push('Faltan los datos de la hipoteca mixta.');
    } else {
      if (input.mixed.fixedYears < 1 || input.mixed.fixedYears >= input.termYears) {
        errors.push('El período fijo debe ser menor que el plazo total y de al menos 1 año.');
      }
      if (input.mixed.fixedTin < 0 || input.mixed.fixedTin > 15) {
        errors.push('El TIN del tramo fijo debe estar entre 0% y 15%.');
      }
      if (input.mixed.spread < 0 || input.mixed.spread > 10) {
        errors.push('El diferencial debe estar entre 0% y 10%.');
      }
    }
  }
  for (const er of input.earlyRepayments ?? []) {
    if (er.amount <= 0) errors.push('El importe de una amortización anticipada debe ser mayor que 0 €.');
    if (er.month < 1 || er.month > input.termYears * 12) {
      errors.push('El mes de amortización anticipada está fuera del plazo del préstamo.');
    }
  }
  return errors;
}

/**
 * Simula el cuadro de amortización completo mes a mes.
 *
 * Reglas clave:
 * - Sistema francés: la cuota se recalcula (reamortiza) cada vez que cambia el tipo de interés
 *   (revisión de euríbor) y cada vez que se aplica una amortización anticipada en modalidad
 *   "reducir cuota". Es la práctica habitual de las entidades españolas.
 * - Sistema alemán: la cuota de capital es constante (capital total / nº de cuotas restantes en el
 *   momento del cálculo) y solo se recalcula tras una amortización anticipada; los intereses, y por
 *   tanto la cuota total, decrecen mes a mes de forma natural.
 * - Amortización anticipada "reducir plazo": no se recalcula la cuota, el préstamo simplemente
 *   termina antes porque el saldo baja más deprisa.
 */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  const startDate = input.startDate ?? defaultStartDate();
  const totalMonths = Math.round(input.termYears * 12);
  const extraCosts: ExtraCosts = input.extraCosts ?? EMPTY_EXTRA_COSTS;
  const earlyMap = new Map<number, EarlyRepayment[]>();
  for (const er of input.earlyRepayments ?? []) {
    const list = earlyMap.get(er.month) ?? [];
    list.push(er);
    earlyMap.set(er.month, list);
  }

  const rows: PaymentRow[] = [];
  let balance = input.principal;
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;

  let remainingMonths = totalMonths;
  let currentRate = getAnnualRateForMonth(input, 1);
  let currentPayment =
    input.system === 'frances'
      ? frenchPayment(balance, currentRate, remainingMonths)
      : 0;
  let germanPrincipalPortion = input.system === 'aleman' ? balance / remainingMonths : 0;

  let prevRate = currentRate;

  for (let month = 1; month <= totalMonths && balance > 0.005; month++) {
    const annualRate = getAnnualRateForMonth(input, month);
    const rateChanged = month > 1 && Math.abs(annualRate - prevRate) > 1e-9;
    remainingMonths = totalMonths - month + 1;

    if (rateChanged) {
      currentRate = annualRate;
      if (input.system === 'frances') {
        currentPayment = frenchPayment(balance, currentRate, remainingMonths);
      }
      // El sistema alemán no reamortiza por cambio de tipo: la cuota de capital sigue igual,
      // solo cambian los intereses (y por tanto la cuota total) mes a mes.
    } else {
      currentRate = annualRate;
    }

    const periodicRate = currentRate / 100 / 12;
    const interest = round2(balance * periodicRate);
    const isLastScheduledMonth = month === totalMonths;

    let principalPaid: number;
    let payment: number;
    if (input.system === 'frances') {
      payment = round2(currentPayment);
      principalPaid = round2(payment - interest);
    } else {
      principalPaid = round2(Math.min(germanPrincipalPortion, balance));
      payment = round2(principalPaid + interest);
    }

    // En la última cuota programada (o si el redondeo dejaría un resto residual),
    // se ajusta el capital amortizado para que el saldo quede exactamente en 0 €
    // y no se arrastren céntimos por errores de redondeo acumulados.
    if (isLastScheduledMonth || principalPaid >= balance - 0.005) {
      principalPaid = round2(balance);
      payment = round2(principalPaid + interest);
    }

    // El saldo se mantiene en precisión completa entre iteraciones (solo se redondea
    // para presentación) para no arrastrar errores de redondeo acumulados a lo largo
    // de cientos de cuotas.
    balance = balance - principalPaid;
    if (balance < 0.005) balance = 0;

    // Amortización anticipada aplicada al final del mes.
    let extraRepayment = 0;
    const events = earlyMap.get(month);
    if (events && balance > 0) {
      for (const ev of events) {
        const applied = Math.min(ev.amount, balance);
        balance = round2(balance - applied);
        extraRepayment += applied;

        if (balance > 0.005) {
          const remAfter = totalMonths - month;
          if (ev.mode === 'reducirCuota') {
            if (input.system === 'frances') {
              currentPayment = frenchPayment(balance, currentRate, Math.max(remAfter, 1));
            } else {
              germanPrincipalPortion = balance / Math.max(remAfter, 1);
            }
          }
          // 'reducirPlazo': no se toca la cuota/porción de capital; el préstamo se
          // acortará de forma natural en las siguientes iteraciones.
        }
      }
    }

    cumulativeInterest = round2(cumulativeInterest + interest);
    cumulativePrincipal = round2(cumulativePrincipal + principalPaid + extraRepayment);

    rows.push({
      index: month,
      mortgageYear: Math.ceil(month / 12),
      date: addMonths(startDate, month - 1),
      payment,
      interest,
      principalPaid,
      balance: Math.max(balance, 0),
      cumulativeInterest,
      cumulativePrincipal,
      appliedRate: currentRate,
      extraRepayment: extraRepayment > 0 ? extraRepayment : undefined,
      rateChanged,
    });

    prevRate = annualRate;

    if (balance <= 0.005) break;
  }

  const payments = rows.map((r) => r.payment);
  const totalInterest = cumulativeInterest;
  const totalPrincipal = rows.reduce((s, r) => s + r.principalPaid + (r.extraRepayment ?? 0), 0);
  const totalPaid = round2(totalInterest + totalPrincipal);

  const annualSummary = buildAnnualSummary(rows);

  const initialCosts =
    round2(
      (extraCosts.openingFeePct / 100) * input.principal +
        extraCosts.appraisal +
        extraCosts.otherInitial
    ) || 0;
  const annualRecurringCosts = round2(extraCosts.linkedProductsAnnual + extraCosts.insuranceAnnual) || 0;
  const years = rows.length / 12;
  const totalCostWithExtras = round2(totalPaid + initialCosts + annualRecurringCosts * years);

  // Para poder mostrar el ahorro por amortización anticipada, se calcula también el
  // escenario "sin amortizaciones" y se comparan los intereses totales.
  let interestSaved = 0;
  let monthsSaved = 0;
  if ((input.earlyRepayments?.length ?? 0) > 0) {
    const baseline = calculateMortgage({ ...input, earlyRepayments: [] });
    interestSaved = round2(baseline.totalInterest - totalInterest);
    monthsSaved = baseline.effectiveMonths - rows.length;
  }

  return {
    rows,
    annualSummary,
    initialPayment: payments[0] ?? 0,
    maxPayment: payments.length ? Math.max(...payments) : 0,
    minPayment: payments.length ? Math.min(...payments) : 0,
    totalInterest,
    totalPaid,
    totalPrincipal: round2(totalPrincipal),
    interestToPrincipalRatio: totalPaid > 0 ? round2((totalInterest / totalPaid) * 100) : 0,
    effectiveMonths: rows.length,
    payoffDate: rows.length ? rows[rows.length - 1].date : startDate,
    initialCosts,
    annualRecurringCosts,
    totalCostWithExtras,
    interestSaved,
    monthsSaved,
  };
}

function buildAnnualSummary(rows: PaymentRow[]): AnnualSummaryRow[] {
  const map = new Map<number, AnnualSummaryRow & { rateSum: number; count: number }>();
  for (const r of rows) {
    const existing = map.get(r.mortgageYear);
    if (existing) {
      existing.totalPayment = round2(existing.totalPayment + r.payment);
      existing.totalInterest = round2(existing.totalInterest + r.interest);
      existing.totalPrincipal = round2(existing.totalPrincipal + r.principalPaid + (r.extraRepayment ?? 0));
      existing.endBalance = r.balance;
      existing.rateSum += r.appliedRate;
      existing.count += 1;
    } else {
      map.set(r.mortgageYear, {
        year: r.mortgageYear,
        totalPayment: r.payment,
        totalInterest: r.interest,
        totalPrincipal: r.principalPaid + (r.extraRepayment ?? 0),
        endBalance: r.balance,
        avgRate: 0,
        rateSum: r.appliedRate,
        count: 1,
      });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => a.year - b.year)
    .map((y) => ({
      year: y.year,
      totalPayment: y.totalPayment,
      totalInterest: y.totalInterest,
      totalPrincipal: y.totalPrincipal,
      endBalance: y.endBalance,
      avgRate: round4(y.rateSum / y.count),
    }));
}

/** Sensibilidad aproximada: incremento de cuota inicial por cada +X puntos de euríbor. */
export function euriborSensitivity(
  input: MortgageInput,
  deltaPct: number = 0.5
): { deltaPayment: number; basePayment: number } {
  if (input.type === 'fija') return { deltaPayment: 0, basePayment: calculateMortgage(input).initialPayment };
  const base = calculateMortgage(input);
  const bumped: MortgageInput =
    input.type === 'variable'
      ? {
          ...input,
          variable: {
            ...input.variable!,
            euriborScenario: { ...input.variable!.euriborScenario, initialRate: input.variable!.euriborScenario.initialRate + deltaPct },
          },
        }
      : {
          ...input,
          mixed: {
            ...input.mixed!,
            euriborScenario: { ...input.mixed!.euriborScenario, initialRate: input.mixed!.euriborScenario.initialRate + deltaPct },
          },
        };
  const bumpedResult = calculateMortgage(bumped);
  // Compara la primera cuota del tramo variable (no la inicial, que puede ser la fase fija).
  const baseVariableRow = base.rows.find((r) => r.rateChanged) ?? base.rows[0];
  const bumpedVariableRow = bumpedResult.rows.find((r) => r.rateChanged) ?? bumpedResult.rows[0];
  return {
    deltaPayment: round2((bumpedVariableRow?.payment ?? 0) - (baseVariableRow?.payment ?? 0)),
    basePayment: baseVariableRow?.payment ?? base.initialPayment,
  };
}
