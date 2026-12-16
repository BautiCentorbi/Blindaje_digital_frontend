import { restoreEnie, restoreEnieFromN } from "./names";

export type ScannedDocument = {
  /** Solo números. */
  documentId: string;
  firstName: string;
  lastName: string;
  /** Foto del DNI, para comparar en pantalla. No se envía ni se guarda. */
  image?: string;
};

const DOCUMENT = /^\d{7,8}$/;

const titleCase = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/(^|[\s'-])\p{L}/gu, (letter) => letter.toUpperCase());

const isUtf8 = new TextDecoder("utf-8", { fatal: true });
const latin = new TextDecoder("windows-1252");

/**
 * Cada tanda de DNI codifica la "Ñ" a su manera: como UTF-8, como Latin-1, o con un código
 * que en Latin-1 se ve como otro símbolo ("¥", "?"). En un nombre, ese símbolo solo puede ser una letra perdida.
 */
export function decodeBarcode(bytes: Uint8Array) {
  let text: string;
  try {
    text = isUtf8.decode(bytes);
  } catch {
    text = latin.decode(bytes);
  }
  return text.replace(/Ã[\u0091‘]/g, "Ñ");
}

const repairName = (name: string) =>
  restoreEnie(titleCase(name.replace(/[^\p{L}\s'.-]/gu, "Ñ")));

/**
 * Código de barras del DNI. Hay dos formatos en circulación:
 * - tarjeta: trámite@APELLIDO@NOMBRES@sexo@DNI@ejemplar@nacimiento@emisión
 * - anterior: @DNI@ejemplar@número@APELLIDO@NOMBRES@nacionalidad@...
 */
export function parseBarcode(text: string): ScannedDocument | null {
  const fields = text.split("@").map((field) => field.trim());
  const [number, lastName, firstName] = text.startsWith("@")
    ? [fields[1], fields[4], fields[5]]
    : [fields[4], fields[1], fields[2]];

  const documentId = number?.replace(/\D/g, "").replace(/^0+/, "") ?? "";
  if (!DOCUMENT.test(documentId) || !lastName || !firstName) return null;
  return {
    documentId,
    lastName: repairName(lastName),
    firstName: repairName(firstName),
  };
}

// Letras que el OCR confunde con números.
const LOOKALIKES: Record<string, string> = {
  O: "0", D: "0", Q: "0", I: "1", L: "1", Z: "2", A: "4", S: "5", G: "6", T: "7", B: "8",
};
const toDigits = (text: string) =>
  text.replace(/[A-Z]/g, (letter) => LOOKALIKES[letter] ?? letter);

/** Dígito de control de la norma ICAO 9303: detecta un número mal leído. */
function checkDigit(digits: string) {
  const weights = [7, 3, 1];
  const sum = [...digits].reduce(
    (total, digit, index) => total + Number(digit) * weights[index % 3],
    0,
  );
  return String(sum % 10);
}

/** Las tres líneas con "<<<" del dorso. */
function parseMachineZone(text: string): ScannedDocument | null {
  const lines = text
    .toUpperCase()
    .split("\n")
    .map((line) => line.replace(/\s/g, "").replace(/[«‹]/g, "<"));

  const start = lines.findIndex((line) => /ARG[0-9A-Z]{7,8}</.test(line));
  const match = lines[start]?.match(/ARG([0-9A-Z]{7,8})<{1,2}([0-9A-Z])/);
  if (!match) return null;

  const documentId = toDigits(match[1]);
  if (
    !DOCUMENT.test(documentId) ||
    checkDigit(documentId) !== toDigits(match[2])
  ) {
    return null;
  }

  const names = lines
    .slice(start + 1)
    .map((line) => line.match(/^([A-Z<]*?[A-Z])<<([A-Z][A-Z<]*)/))
    .find(Boolean);
  const clean = (part = "") =>
    restoreEnieFromN(titleCase(part.split("<<")[0].replace(/</g, " ")));
  return {
    documentId,
    lastName: clean(names?.[1]),
    firstName: clean(names?.[2]),
  };
}

/** El texto impreso del frente. */
function parsePrintedText(text: string): ScannedDocument | null {
  const number = text.match(/\b\d{1,2}[.,]\s?\d{3}[.,]\s?\d{3}\b/)?.[0];
  const documentId = number?.replace(/\D/g, "") ?? "";
  if (!DOCUMENT.test(documentId)) return null;

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const after = (label: RegExp) => {
    const index = lines.findIndex((line) => label.test(line));
    const value = index < 0 ? "" : (lines[index + 1] ?? "");
    return titleCase(value.match(/\p{Lu}[\p{Lu}\s'-]+/u)?.[0] ?? "");
  };
  return {
    documentId,
    lastName: after(/apellido|surname/i),
    firstName: after(/nombre|\bname/i),
  };
}

/** Si alguno de esos DNI aparece en el texto, aunque el OCR haya confundido letras con números. */
export function findDocument(text: string, documents: string[]) {
  const compact = text.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const digits = toDigits(compact);
  return documents.find(
    (document) => compact.includes(document) || digits.includes(document),
  );
}

export const parseText = (text: string) =>
  parseMachineZone(text) ?? parsePrintedText(text);
