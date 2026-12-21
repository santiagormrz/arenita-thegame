/**
 * Pool de objetos reutilizables (bichitos, puntos, nubecitas): evita crear y tirar objetos
 * en cada enemigo eliminado. `items` tiene también los inactivos; recorrer `active()`.
 */
export class Pool<T extends { active: boolean }> {
  readonly items: T[] = [];

  constructor(private readonly create: () => T) {}

  /** Devuelve uno inactivo (o crea uno nuevo) ya marcado como activo. */
  acquire(): T {
    let item = this.items.find((i) => !i.active);
    if (!item) {
      item = this.create();
      this.items.push(item);
    }
    item.active = true;
    return item;
  }

  active(): T[] {
    return this.items.filter((i) => i.active);
  }

  clear(): void {
    for (const i of this.items) i.active = false;
  }
}
