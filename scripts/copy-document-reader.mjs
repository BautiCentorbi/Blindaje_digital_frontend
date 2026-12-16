// Copia a public/ los archivos del lector de DNI, para no depender de un servidor externo.
import { copyFileSync, mkdirSync } from "node:fs";
import { basename } from "node:path";

const TARGET = "public/document-reader";
const FILES = [
  "zxing-wasm/dist/reader/zxing_reader.wasm",
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
  "tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js",
  "@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz",
];

mkdirSync(TARGET, { recursive: true });
for (const file of FILES) {
  copyFileSync(`node_modules/${file}`, `${TARGET}/${basename(file)}`);
}
