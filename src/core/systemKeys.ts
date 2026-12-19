import { SYSTEM_KEYS, type SystemKey } from './input/bindings';

/**
 * Teclas globales que se atienden en el mismo evento del teclado
 * (pantalla completa necesita un gesto del usuario, no puede esperar al próximo paso).
 */
export function installSystemKeys(handlers: Record<SystemKey, () => void>): () => void {
  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    for (const key of Object.keys(SYSTEM_KEYS) as SystemKey[]) {
      if ((SYSTEM_KEYS[key] as readonly string[]).includes(e.code)) {
        e.preventDefault();
        handlers[key]();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
