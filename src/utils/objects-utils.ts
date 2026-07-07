export function objectsMap<T>(object: Record<string, T>, func: (key: string, value: T) => T): Record<string, T> {
  const mappedObject: Record<string, T> = {};
  for (const key in object) {
    if (Object.prototype.hasOwnProperty.call(object, key)) {
      mappedObject[key] = func(key, object[key]);
    }
  }
  return mappedObject;
}

export function objectsCompare(x: unknown, y: unknown): boolean {
  if (x === y) return true;
  if (!(x instanceof Object) || !(y instanceof Object)) return false;
  if (x.constructor !== y.constructor) return false;

  for (const p in x) {
    if (!Object.prototype.hasOwnProperty.call(x, p)) continue;
    if (!Object.prototype.hasOwnProperty.call(y, p)) return false;
    if ((x as Record<string, unknown>)[p] === (y as Record<string, unknown>)[p]) continue;
    if (typeof (x as Record<string, unknown>)[p] !== 'object') return false;
    if (!objectsCompare((x as Record<string, unknown>)[p], (y as Record<string, unknown>)[p])) return false;
  }

  for (const p in y) {
    if (Object.prototype.hasOwnProperty.call(y, p) && !Object.prototype.hasOwnProperty.call(x, p)) return false;
  }

  return true;
}