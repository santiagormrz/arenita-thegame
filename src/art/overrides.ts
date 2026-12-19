/**
 * Reemplazo de hojas generadas por PNG dibujados a mano.
 * `public/sprites/overrides.json` mapea clave de hoja → archivo PNG en `public/sprites/`.
 */
export const OVERRIDES_MANIFEST = 'sprites/overrides.json';
export const OVERRIDES_DIR = 'sprites/';

const SAFE_FILE = /^[\w-]+\.png$/;

/** Valida el manifiesto; descarta (con aviso) entradas inválidas. */
export function parseOverrides(data: unknown, warn: (msg: string) => void = () => {}): Map<string, string> {
  const result = new Map<string, string>();
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    if (data !== undefined) warn('overrides.json debe ser un objeto { clave: "archivo.png" }');
    return result;
  }
  for (const [key, file] of Object.entries(data)) {
    if (typeof file === 'string' && SAFE_FILE.test(file)) result.set(key, file);
    else warn(`overrides.json: entrada inválida para "${key}"`);
  }
  return result;
}

/** Clave de textura con la que se carga el PNG de reemplazo. */
export function overrideTextureKey(sheetKey: string): string {
  return `${sheetKey}--override`;
}
