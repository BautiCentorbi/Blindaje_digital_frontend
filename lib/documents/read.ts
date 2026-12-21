import type { PSM, Worker } from "tesseract.js";
import {
  decodeBarcode,
  findDocument,
  parseBarcode,
  parseText,
  type ScannedDocument,
} from "./parse";

// Los copia scripts/copy-document-reader.mjs. Todo corre en el dispositivo: la imagen no sale de acá.
const FILES = "/document-reader";
const MAX_TEXT_WIDTH = 2000;
const MAX_FILE_WIDTH = 2400;
// Modos de página de Tesseract.
const PSM_AUTO = "3" as PSM;
const PSM_SPARSE = "11" as PSM;
const PHOTO_WIDTH = 1280;
const PHOTO_QUALITY = 0.7;

let barcodeReader: Promise<typeof import("zxing-wasm/reader")> | null = null;

async function importBarcodeReader() {
  const reader = await import("zxing-wasm/reader");
  // Cada intento pasa una función nueva: con la misma, la librería repite la carga que falló.
  await reader.prepareZXingModule({
    overrides: { locateFile: (file: string) => `${FILES}/${file}` },
    fireImmediately: true,
  });
  return reader;
}

function loadBarcodeReader() {
  barcodeReader ??= importBarcodeReader().catch((cause) => {
    // Pudo ser la conexión: la próxima vez se carga de nuevo.
    barcodeReader = null;
    throw cause;
  });
  return barcodeReader;
}

/** Copia la imagen o el cuadro actual del video, achicándola si hace falta. */
export function toCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  maxWidth = Number.POSITIVE_INFINITY,
) {
  const scale = Math.min(1, maxWidth / width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context?.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function fileToCanvas(file: Blob) {
  const image = await createImageBitmap(file);
  return toCanvas(image, image.width, image.height, MAX_FILE_WIDTH);
}

/** Foto liviana para mostrar o guardar, como data URL. */
export const toPhoto = (source: HTMLCanvasElement) =>
  toCanvas(source, source.width, source.height, PHOTO_WIDTH).toDataURL(
    "image/jpeg",
    PHOTO_QUALITY,
  );

/** Código de barras: los datos son exactos, sin interpretar letras. */
export async function readBarcode(
  canvas: HTMLCanvasElement,
): Promise<ScannedDocument | null> {
  const { readBarcodes } = await loadBarcodeReader();
  const image = canvas
    .getContext("2d")
    ?.getImageData(0, 0, canvas.width, canvas.height);
  if (!image) return null;

  const found = await readBarcodes(image, {
    formats: ["PDF417"],
    tryHarder: true,
  });
  for (const { isValid, bytes } of found) {
    const document = isValid ? parseBarcode(decodeBarcode(bytes)) : null;
    if (document) return document;
  }
  return null;
}

async function withTextReader<T>(
  task: (worker: Worker) => Promise<T>,
): Promise<T> {
  const { createWorker, OEM } = await import("tesseract.js");
  const worker = await createWorker("spa", OEM.LSTM_ONLY, {
    workerPath: `${FILES}/worker.min.js`,
    corePath: FILES,
    langPath: FILES,
    workerBlobURL: false,
  });
  try {
    return await task(worker);
  } finally {
    await worker.terminate();
  }
}

const forText = (source: HTMLCanvasElement) =>
  toCanvas(source, source.width, source.height, MAX_TEXT_WIDTH);

/** OCR: para cuando el código no se ve o está gastado. */
export const readText = (source: HTMLCanvasElement) =>
  withTextReader(async (worker) => {
    const { data } = await worker.recognize(forText(source));
    return parseText(data.text);
  });

function rotate(source: HTMLCanvasElement, degrees: number) {
  const isSideways = degrees % 180 === 90;
  const canvas = document.createElement("canvas");
  canvas.width = isSideways ? source.height : source.width;
  canvas.height = isSideways ? source.width : source.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context?.translate(canvas.width / 2, canvas.height / 2);
  context?.rotate((degrees * Math.PI) / 180);
  context?.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}

export async function rotatePhoto(photo: string) {
  const image = await createImageBitmap(await (await fetch(photo)).blob());
  return toPhoto(rotate(toCanvas(image, image.width, image.height), 90));
}

/**
 * Busca a cuál de esos DNI pertenece un carnet. Insiste de varias maneras, porque el fondo impreso,
 * los reflejos o una foto torcida confunden al OCR.
 */
export async function findLicenseOwner(
  source: HTMLCanvasElement,
  documents: string[],
) {
  const { readBarcodes } = await loadBarcodeReader();
  const image = source
    .getContext("2d")
    ?.getImageData(0, 0, source.width, source.height);
  const codes = image
    ? await readBarcodes(image, { formats: ["PDF417", "QRCode"] })
    : [];
  for (const { text } of codes) {
    const owner = findDocument(text, documents);
    if (owner) return owner;
  }

  return withTextReader(async (worker) => {
    const upright = forText(source);
    for (const [degrees, isSparse] of [
      [0, false],
      [0, true],
      [-8, true],
      [8, true],
      [90, true],
      [270, true],
      [180, true],
    ] as const) {
      const canvas = degrees ? rotate(upright, degrees) : upright;
      await worker.setParameters({
        // Texto suelto, separando la tinta del fondo por zonas y no en toda la imagen.
        tessedit_pageseg_mode: isSparse ? PSM_SPARSE : PSM_AUTO,
        thresholding_method: isSparse ? "2" : "0",
      });
      const { data } = await worker.recognize(canvas);
      const owner = findDocument(data.text, documents);
      if (owner) return owner;
    }
    return undefined;
  });
}
