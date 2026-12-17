/**
 * Secciones vacías o que todavía usan datos de ejemplo: no figuran en el menú ni en el panel y no
 * se pueden abrir. Sacar cada una de la lista cuando funcione de verdad.
 */
const HIDDEN_SECTIONS = [
  "/guardia/tareas",
  "/guardia/rondas",
  "/ajustes",
];

export const isSectionHidden = (pathname: string) =>
  HIDDEN_SECTIONS.some(
    (section) => pathname === section || pathname.startsWith(`${section}/`),
  );
