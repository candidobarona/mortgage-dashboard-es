import { useMemo } from 'react';
import type { MortgageInput } from '../types/mortgage';
import { euriborSensitivity } from '../engine/mortgageCalculator';
import { formatCurrency } from '../utils/format';

export function SensitivityNote({ input }: { input: MortgageInput }) {
  const sensitivity = useMemo(() => euriborSensitivity(input, 0.5), [input]);
  if (input.type === 'fija') return null;
  return (
    <div className="callout">
      <span>
        <strong>Sensibilidad al euríbor:</strong> cada +0,50 puntos de euríbor podría aumentar la
        cuota del tramo variable en aproximadamente{' '}
        <strong>{formatCurrency(sensitivity.deltaPayment, true)}</strong> al mes, sobre una cuota
        de referencia de {formatCurrency(sensitivity.basePayment, true)}.
      </span>
    </div>
  );
}
