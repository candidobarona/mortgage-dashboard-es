import { describe, it, expect } from 'vitest';
import {
  calculateMortgage,
  frenchPayment,
  getEuriborForYear,
  validateMortgageInput,
} from './mortgageCalculator';
import type { MortgageInput } from '../types/mortgage';

describe('frenchPayment', () => {
  it('calcula la cuota francesa con la fórmula de anualidad (caso conocido)', () => {
    // 250.000 € a 30 años (360 meses) al 2,60% TIN -> cuota ~ 1.000,85 €
    const payment = frenchPayment(250_000, 2.6, 360);
    expect(payment).toBeCloseTo(1000.85, 1);
  });

  it('con tipo 0% reparte el capital a partes iguales', () => {
    const payment = frenchPayment(12_000, 0, 12);
    expect(payment).toBeCloseTo(1000, 6);
  });
});

describe('getEuriborForYear', () => {
  it('escenario central se mantiene constante', () => {
    const scenario = { type: 'central' as const, initialRate: 2.1 };
    expect(getEuriborForYear(scenario, 1)).toBeCloseTo(2.1);
    expect(getEuriborForYear(scenario, 10)).toBeCloseTo(2.1);
  });

  it('escenario optimista desciende y no baja de 0%', () => {
    const scenario = { type: 'optimista' as const, initialRate: 1.0 };
    expect(getEuriborForYear(scenario, 1)).toBeCloseTo(1.0);
    expect(getEuriborForYear(scenario, 20)).toBeGreaterThanOrEqual(0);
  });

  it('escenario personalizado usa carry-forward entre puntos', () => {
    const scenario = {
      type: 'personalizado' as const,
      initialRate: 2.0,
      points: [
        { year: 1, rate: 2.0 },
        { year: 5, rate: 3.0 },
      ],
    };
    expect(getEuriborForYear(scenario, 1)).toBe(2.0);
    expect(getEuriborForYear(scenario, 3)).toBe(2.0);
    expect(getEuriborForYear(scenario, 5)).toBe(3.0);
    expect(getEuriborForYear(scenario, 10)).toBe(3.0);
  });
});

function baseFixedInput(overrides: Partial<MortgageInput> = {}): MortgageInput {
  return {
    principal: 250_000,
    termYears: 30,
    system: 'frances',
    type: 'fija',
    fixed: { tin: 2.6 },
    startDate: '2026-09-01',
    ...overrides,
  };
}

describe('calculateMortgage — sistema francés, tipo fijo', () => {
  const result = calculateMortgage(baseFixedInput());

  it('genera 360 cuotas para un plazo de 30 años', () => {
    expect(result.rows).toHaveLength(360);
    expect(result.effectiveMonths).toBe(360);
  });

  it('la cuota es aproximadamente constante durante toda la vida del préstamo', () => {
    const first = result.rows[0].payment;
    const last = result.rows[result.rows.length - 1].payment;
    expect(Math.abs(first - last)).toBeLessThan(1);
  });

  it('el saldo final es 0', () => {
    expect(result.rows[result.rows.length - 1].balance).toBe(0);
  });

  it('capital amortizado total coincide con el principal (sin desviaciones de redondeo relevantes)', () => {
    expect(result.totalPrincipal).toBeCloseTo(250_000, 0);
  });

  it('intereses + capital = total pagado', () => {
    expect(result.totalPaid).toBeCloseTo(result.totalInterest + result.totalPrincipal, 1);
  });

  it('al principio se paga proporcionalmente más interés que capital, y al final al revés', () => {
    const firstRow = result.rows[0];
    const lastRow = result.rows[result.rows.length - 2];
    expect(firstRow.interest).toBeGreaterThan(firstRow.principalPaid);
    expect(lastRow.principalPaid).toBeGreaterThan(lastRow.interest);
  });
});

describe('calculateMortgage — sistema alemán', () => {
  const result = calculateMortgage(baseFixedInput({ system: 'aleman', termYears: 10 }));

  it('la cuota de capital es constante', () => {
    const principalPayments = result.rows.map((r) => r.principalPaid);
    const first = principalPayments[0];
    for (const p of principalPayments.slice(0, -1)) {
      expect(Math.abs(p - first)).toBeLessThan(0.02);
    }
  });

  it('la cuota total es decreciente', () => {
    expect(result.rows[0].payment).toBeGreaterThan(result.rows[result.rows.length - 1].payment);
  });

  it('el saldo llega a 0', () => {
    expect(result.rows[result.rows.length - 1].balance).toBe(0);
  });
});

describe('calculateMortgage — tipo variable', () => {
  it('aplica euríbor + diferencial y revisa el tipo según la frecuencia indicada', () => {
    const input = baseFixedInput({
      type: 'variable',
      fixed: undefined,
      termYears: 20,
      variable: {
        spread: 0.7,
        reviewFrequencyMonths: 12,
        euriborScenario: { type: 'central', initialRate: 2.1 },
      },
    });
    const result = calculateMortgage(input);
    expect(result.rows[0].appliedRate).toBeCloseTo(2.8, 6);
    // Con escenario central, el tipo no cambia a lo largo del préstamo.
    expect(result.rows[result.rows.length - 1].appliedRate).toBeCloseTo(2.8, 6);
  });

  it('un escenario pesimista incrementa el tipo aplicado con el tiempo', () => {
    const input = baseFixedInput({
      type: 'variable',
      fixed: undefined,
      termYears: 20,
      variable: {
        spread: 0.7,
        reviewFrequencyMonths: 12,
        euriborScenario: { type: 'pesimista', initialRate: 2.1 },
      },
    });
    const result = calculateMortgage(input);
    const first = result.rows[0].appliedRate;
    const last = result.rows[result.rows.length - 1].appliedRate;
    expect(last).toBeGreaterThan(first);
  });
});

describe('calculateMortgage — tipo mixto', () => {
  it('usa el TIN fijo en la fase 1 y euríbor+diferencial en la fase 2', () => {
    const input = baseFixedInput({
      type: 'mixta',
      fixed: undefined,
      termYears: 30,
      mixed: {
        fixedYears: 5,
        fixedTin: 2.1,
        spread: 0.7,
        reviewFrequencyMonths: 12,
        euriborScenario: { type: 'central', initialRate: 2.5 },
      },
    });
    const result = calculateMortgage(input);
    expect(result.rows[0].appliedRate).toBeCloseTo(2.1, 6);
    expect(result.rows[59].appliedRate).toBeCloseTo(2.1, 6);
    expect(result.rows[60].appliedRate).toBeCloseTo(3.2, 6); // mes 61: euríbor 2,5 + 0,7
    expect(result.rows[60].rateChanged).toBe(true);
  });
});

describe('calculateMortgage — amortización anticipada', () => {
  const withEarly = baseFixedInput({
    termYears: 20,
    earlyRepayments: [{ id: '1', month: 24, amount: 20_000, mode: 'reducirPlazo' }],
  });

  it('reducir plazo: el préstamo termina antes que sin amortizar', () => {
    const base = calculateMortgage(baseFixedInput({ termYears: 20 }));
    const result = calculateMortgage(withEarly);
    expect(result.effectiveMonths).toBeLessThan(base.effectiveMonths);
    expect(result.rows[23].extraRepayment).toBe(20_000);
  });

  it('reducir cuota: el préstamo dura lo mismo pero la cuota baja', () => {
    const withEarlyQuota = baseFixedInput({
      termYears: 20,
      earlyRepayments: [{ id: '1', month: 24, amount: 20_000, mode: 'reducirCuota' }],
    });
    const base = calculateMortgage(baseFixedInput({ termYears: 20 }));
    const result = calculateMortgage(withEarlyQuota);
    expect(result.effectiveMonths).toBe(base.effectiveMonths);
    expect(result.rows[24].payment).toBeLessThan(base.rows[24].payment);
  });

  it('calcula el ahorro de intereses frente al escenario sin amortizar', () => {
    const result = calculateMortgage(withEarly);
    expect(result.interestSaved).toBeGreaterThan(0);
    expect(result.monthsSaved).toBeGreaterThan(0);
  });
});

describe('calculateMortgage — redondeo y última cuota', () => {
  it('el saldo pendiente nunca es negativo', () => {
    const result = calculateMortgage(baseFixedInput({ principal: 99_999.37, termYears: 7 }));
    for (const row of result.rows) {
      expect(row.balance).toBeGreaterThanOrEqual(0);
    }
    expect(result.rows[result.rows.length - 1].balance).toBe(0);
  });

  it('funciona con hipotecas largas (40 años, 480 cuotas) sin errores acumulativos relevantes', () => {
    const result = calculateMortgage(baseFixedInput({ termYears: 40 }));
    expect(result.rows).toHaveLength(480);
    expect(result.totalPrincipal).toBeCloseTo(250_000, 0);
    expect(result.rows[result.rows.length - 1].balance).toBe(0);
  });
});

describe('validateMortgageInput', () => {
  it('rechaza importes y plazos inválidos', () => {
    const errors = validateMortgageInput(baseFixedInput({ principal: 0, termYears: 50 }));
    expect(errors.length).toBeGreaterThan(0);
  });

  it('rechaza un período fijo mayor o igual que el plazo total en hipoteca mixta', () => {
    const errors = validateMortgageInput(
      baseFixedInput({
        type: 'mixta',
        fixed: undefined,
        termYears: 10,
        mixed: {
          fixedYears: 10,
          fixedTin: 2,
          spread: 0.7,
          reviewFrequencyMonths: 12,
          euriborScenario: { type: 'central', initialRate: 2 },
        },
      })
    );
    expect(errors.some((e) => e.includes('período fijo'))).toBe(true);
  });

  it('acepta una configuración válida', () => {
    const errors = validateMortgageInput(baseFixedInput());
    expect(errors).toHaveLength(0);
  });
});
