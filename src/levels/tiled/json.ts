/** Lectura segura de JSON desconocido (sin `any`): cada función valida o tira un error claro. */

export type Json = Record<string, unknown>;

export class TiledError extends Error {}

export function isObject(v: unknown): v is Json {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function obj(v: unknown, what: string): Json {
  if (!isObject(v)) throw new TiledError(`${what}: se esperaba un objeto`);
  return v;
}

export function arr(v: unknown, what: string): unknown[] {
  if (!Array.isArray(v)) throw new TiledError(`${what}: se esperaba una lista`);
  return v;
}

export function num(v: unknown, what: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TiledError(`${what}: se esperaba un número`);
  return v;
}

export function str(v: unknown, what: string): string {
  if (typeof v !== 'string') throw new TiledError(`${what}: se esperaba un texto`);
  return v;
}

export function optStr(v: unknown): string | undefined {
  return typeof v === 'string' ? v : undefined;
}

export function optNum(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/** Propiedades personalizadas de Tiled (`properties: [{name, type, value}]`) como diccionario. */
export function props(v: unknown): Map<string, string | number | boolean> {
  const out = new Map<string, string | number | boolean>();
  if (!Array.isArray(v)) return out;
  for (const p of v) {
    if (!isObject(p) || typeof p.name !== 'string') continue;
    const value = p.value;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') out.set(p.name, value);
  }
  return out;
}
