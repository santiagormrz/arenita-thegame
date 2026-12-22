/** Nombres cortos de teclas (por `KeyboardEvent.code`) para mostrar en Opciones. Puro. */
const NAMES: Readonly<Record<string, string>> = {
  ArrowLeft: 'IZQ',
  ArrowRight: 'DER',
  ArrowUp: 'ARRIBA',
  ArrowDown: 'ABAJO',
  Space: 'ESPACIO',
  Enter: 'ENTER',
  Escape: 'ESC',
  ShiftLeft: 'SHIFT',
  ShiftRight: 'SHIFT DER',
  ControlLeft: 'CTRL',
  ControlRight: 'CTRL DER',
  AltLeft: 'ALT',
  AltRight: 'ALT DER',
  Tab: 'TAB',
  Backspace: 'BORRAR',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Minus: '-',
  NumpadEnter: 'ENTER NUM',
};

export function keyLabel(code: string): string {
  const named = NAMES[code];
  if (named) return named;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (code.startsWith('Numpad')) return `NUM ${code.slice(6).toUpperCase()}`;
  return code.toUpperCase();
}

export function keysLabel(codes: readonly string[], max = 2): string {
  return codes.length === 0 ? '-' : codes.slice(0, max).map(keyLabel).join(' ');
}
