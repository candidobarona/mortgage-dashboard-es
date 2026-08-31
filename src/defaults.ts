import type { EuriborScenario, MortgageInput } from './types/mortgage';
import { EMPTY_EXTRA_COSTS } from './types/mortgage';

export const DEFAULT_EURIBOR_SCENARIO: EuriborScenario = {
  type: 'central',
  initialRate: 2.1,
};

/** Ejemplo inicial: 250.000 €, 30 años, fija al 2,60%, sistema francés. */
export const DEFAULT_INPUT: MortgageInput = {
  principal: 250_000,
  termYears: 30,
  system: 'frances',
  type: 'fija',
  fixed: { tin: 2.6 },
  taeInformative: 2.85,
  variable: {
    spread: 0.7,
    reviewFrequencyMonths: 12,
    euriborScenario: DEFAULT_EURIBOR_SCENARIO,
  },
  mixed: {
    fixedYears: 5,
    fixedTin: 2.1,
    spread: 0.7,
    reviewFrequencyMonths: 12,
    euriborScenario: DEFAULT_EURIBOR_SCENARIO,
  },
  extraCosts: EMPTY_EXTRA_COSTS,
  earlyRepayments: [],
};

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export const SCENARIO_PALETTE = ['#0e4640', '#b9862f', '#5b7a8c', '#a23b2e', '#5c7a3f'];
