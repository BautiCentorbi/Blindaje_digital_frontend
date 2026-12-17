/**
 * Se guarda solo el número: "12" se muestra "Residencia 12". Los registros viejos de la bitácora
 * ya traen la palabra ("Casa 14") y quedan como se anotaron.
 */
export const formatUnit = (unit: string) =>
  /^\p{L}{3,}/u.test(unit) ? unit : `Residencia ${unit}`;
