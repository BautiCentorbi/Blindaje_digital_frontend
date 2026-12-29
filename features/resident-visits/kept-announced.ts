/** Por cada anunciada que sigue en pie, hasta qué pedido ya se respondió, en este dispositivo. */
const STORAGE_KEY = "anunciadas-en-pie";

export type Kept = Record<string, string>;

/** Un valor roto se toma como vacío: a lo sumo se vuelve a preguntar. */
export function getKept(): Kept {
  if (typeof window === "undefined") return {};
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}",
    );
    return stored && typeof stored === "object" ? (stored as Kept) : {};
  } catch {
    return {};
  }
}

export const saveKept = (kept: Kept) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
