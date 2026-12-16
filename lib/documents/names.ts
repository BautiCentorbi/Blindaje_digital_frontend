/**
 * El código de barras de algunos DNI viene sin la "Ñ": "NUÑEZ" se lee "NUEZ".
 * Solo van palabras que sin la "Ñ" no son otro nombre: faltan a propósito Mariño (Mario),
 * Fariña (Faria), Piñero (Piero) y Piña (Pía).
 */
const WITH_ENIE = [
  "acuña", "antuña", "avendaño", "baños", "begoña", "bolaños", "briceño",
  "cañas", "cañete", "cañizares", "cañuelo", "carreño", "castañeda",
  "castañeira", "castaño", "cedeño", "dueñas", "españa", "espiñeira",
  "ibañez", "iñaki", "iñigo", "iñiguez", "londoño", "magariños", "marañon",
  "montaña", "montañez", "muñiz", "muñoz", "nuñes", "nuñez", "ocaña",
  "ordoñes", "ordoñez", "ormeño", "oñate", "patiño", "peña", "peñalba",
  "peñaloza", "piñeiro", "piñeyro", "quiñones", "quiñonez", "riaño",
  "saldaña", "santibañez", "ureña", "viñas", "yañez", "zuñiga",
];

const withoutAccents = (word: string) =>
  word
    .toLowerCase()
    .replace(/[áéíóúü]/g, (letter) => letter.normalize("NFD")[0]);
const withoutEnie = (word: string) => withoutAccents(word).replace(/ñ/g, "");

const KNOWN = new Map(WITH_ENIE.map((word) => [withoutEnie(word), word]));

// Las líneas "<<<" del dorso escriben "N" en lugar de "Ñ". "Pena" también es un apellido.
const KNOWN_WITH_N = new Map(
  WITH_ENIE.filter((word) => word !== "peña").map((word) => [
    word.replace(/ñ/g, "n"),
    word,
  ]),
);

const capitalize = (word: string) => word[0].toUpperCase() + word.slice(1);

const mapWords = (text: string, change: (word: string) => string) =>
  text.replace(/[\p{L}]+/gu, change);

const restore = (name: string, words: Map<string, string>) =>
  mapWords(name, (word) => {
    const known = words.get(withoutAccents(word));
    return known ? capitalize(known) : word;
  });

/** "Gomez Nuez" vuelve a ser "Gomez Nuñez". */
export const restoreEnie = (name: string) => restore(name, KNOWN);
/** "Gomez Nunez" vuelve a ser "Gomez Nuñez". */
export const restoreEnieFromN = (name: string) => restore(name, KNOWN_WITH_N);

/** Igual, pero con un nombre ya corregido a mano en una visita anterior de la misma persona. */
export function restoreFromKnownName<
  T extends { firstName: string; lastName: string },
>(scanned: T, knownName: string): T {
  const known = new Map(
    knownName
      .split(/\s+/)
      .filter((word) => /ñ/i.test(word))
      .map((word) => [withoutEnie(word), word]),
  );
  const correct = (name: string) =>
    mapWords(name, (word) => known.get(withoutAccents(word)) ?? word);
  return {
    ...scanned,
    firstName: correct(scanned.firstName),
    lastName: correct(scanned.lastName),
  };
}
