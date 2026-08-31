import type { MortgageInput, Scenario } from '../types/mortgage';
import { newId, SCENARIO_PALETTE } from '../defaults';

export function scenarioColorForIndex(i: number): string {
  return SCENARIO_PALETTE[i % SCENARIO_PALETTE.length];
}

export function buildScenario(name: string, input: MortgageInput, index: number): Scenario {
  return { id: newId(), name, color: scenarioColorForIndex(index), input };
}
