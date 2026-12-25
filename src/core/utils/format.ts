/** Número con coma decimal, como se escribe en la Argentina. */
export const fixed = (value: number, decimals: number): string =>
  value.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Como `fixed`, pero sin ceros de relleno. */
export const decimal = (value: number): string => value.toLocaleString('es-AR', { maximumFractionDigits: 2 });
