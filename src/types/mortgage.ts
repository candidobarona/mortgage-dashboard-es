// ---------------------------------------------------------------------------
// Tipos de dominio del simulador hipotecario
// ---------------------------------------------------------------------------

/** Método matemático de amortización. Es independiente del "producto" (fija/variable/mixta). */
export type AmortizationSystem = 'frances' | 'aleman';

/** Modalidad de tipo de interés del préstamo. */
export type MortgageType = 'fija' | 'variable' | 'mixta';

export type EuriborScenarioType = 'optimista' | 'central' | 'pesimista' | 'personalizado';

/** Punto editable por el usuario en el escenario "personalizado": año de la hipoteca -> euríbor (%) */
export interface EuriborPoint {
  /** Año de la hipoteca, 1 = primer año. */
  year: number;
  /** Euríbor estimado ese año, en % (ej. 2.5 = 2,50%). */
  rate: number;
}

export interface EuriborScenario {
  type: EuriborScenarioType;
  /** Euríbor de partida (%) usado por los escenarios predefinidos. */
  initialRate: number;
  /** Solo para 'personalizado': lista de puntos año -> tipo. */
  points?: EuriborPoint[];
}

export interface FixedRateConfig {
  /** TIN anual en %, ej. 2.6 */
  tin: number;
}

export interface VariableRateConfig {
  /** Diferencial sobre el euríbor, en puntos porcentuales, ej. 0.7 */
  spread: number;
  /** Frecuencia de revisión del tipo, en meses (6 o 12 habitualmente). */
  reviewFrequencyMonths: 6 | 12;
  euriborScenario: EuriborScenario;
}

export interface MixedRateConfig {
  /** Duración del tramo fijo, en años. */
  fixedYears: number;
  /** TIN del tramo fijo, en %. */
  fixedTin: number;
  spread: number;
  reviewFrequencyMonths: 6 | 12;
  euriborScenario: EuriborScenario;
}

export interface ExtraCosts {
  /** Comisión de apertura, en % sobre el capital. */
  openingFeePct: number;
  /** Tasación, en €. */
  appraisal: number;
  /** Otros costes iniciales (notaría, gestoría, registro...), en €. */
  otherInitial: number;
  /** Coste anual de productos vinculados (ej. tarjeta, plan de pensiones exigido), en €/año. */
  linkedProductsAnnual: number;
  /** Seguro de hogar/vida asociado, en €/año. */
  insuranceAnnual: number;
}

export const EMPTY_EXTRA_COSTS: ExtraCosts = {
  openingFeePct: 0,
  appraisal: 0,
  otherInitial: 0,
  linkedProductsAnnual: 0,
  insuranceAnnual: 0,
};

export type EarlyRepaymentMode = 'reducirCuota' | 'reducirPlazo';

export interface EarlyRepayment {
  id: string;
  /** Número de cuota (mes) en que se aplica, 1-indexado. */
  month: number;
  amount: number;
  mode: EarlyRepaymentMode;
}

export interface MortgageInput {
  principal: number;
  termYears: number;
  system: AmortizationSystem;
  type: MortgageType;
  fixed?: FixedRateConfig;
  variable?: VariableRateConfig;
  mixed?: MixedRateConfig;
  /** TAE informativa, no se usa para calcular la cuota. */
  taeInformative?: number;
  extraCosts?: ExtraCosts;
  earlyRepayments?: EarlyRepayment[];
  /** Fecha ISO (yyyy-mm-dd) de la primera cuota. Si no se indica, se usa el primer día del mes siguiente. */
  startDate?: string;
}

export interface PaymentRow {
  /** Número de cuota, 1-indexado. */
  index: number;
  /** Año de la hipoteca (1, 2, 3...). */
  mortgageYear: number;
  date: string; // ISO yyyy-mm-dd
  payment: number;
  interest: number;
  principalPaid: number;
  balance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
  /** Tipo anual aplicado ese mes, en %. */
  appliedRate: number;
  /** Amortización anticipada aplicada ese mes, si la hay. */
  extraRepayment?: number;
  /** true si ese mes hubo revisión/cambio de tipo. */
  rateChanged?: boolean;
}

export interface AnnualSummaryRow {
  year: number;
  totalPayment: number;
  totalInterest: number;
  totalPrincipal: number;
  endBalance: number;
  avgRate: number;
}

export interface MortgageResult {
  rows: PaymentRow[];
  annualSummary: AnnualSummaryRow[];
  initialPayment: number;
  maxPayment: number;
  minPayment: number;
  totalInterest: number;
  totalPaid: number;
  totalPrincipal: number;
  interestToPrincipalRatio: number;
  effectiveMonths: number;
  payoffDate: string;
  initialCosts: number;
  annualRecurringCosts: number;
  totalCostWithExtras: number;
  interestSaved: number;
  monthsSaved: number;
}

export interface Scenario {
  id: string;
  name: string;
  color: string;
  input: MortgageInput;
}
