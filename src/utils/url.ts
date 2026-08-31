import type { MortgageInput } from '../types/mortgage';

/** Codifica la simulación en base64url para poder compartirla por URL, sin backend. */
export function encodeInputToParam(input: MortgageInput): string {
  const json = JSON.stringify(input);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeParamToInput(param: string): MortgageInput | null {
  try {
    const base64 = param.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as MortgageInput;
  } catch {
    return null;
  }
}

export function buildShareUrl(input: MortgageInput): string {
  const param = encodeInputToParam(input);
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('s', param);
  return url.toString();
}

export function readInputFromUrl(): MortgageInput | null {
  const params = new URLSearchParams(window.location.search);
  const s = params.get('s');
  if (!s) return null;
  return decodeParamToInput(s);
}
