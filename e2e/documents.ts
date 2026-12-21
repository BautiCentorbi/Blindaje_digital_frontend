import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { prepareZXingModule, writeBarcode } from "zxing-wasm/writer";

prepareZXingModule({
  overrides: {
    wasmBinary: readFileSync(
      "node_modules/zxing-wasm/dist/writer/zxing_writer.wasm",
    ).buffer as ArrayBuffer,
  },
});

export type Card = { document: string; lastName: string; firstName: string };

/** Como el código de barras del DNI tarjeta. */
async function drawBarcode({ document, lastName, firstName }: Card) {
  const text = `00123456789@${lastName}@${firstName}@F@${document}@A@01/01/1990@01/01/2020`;
  const { image, error } = await writeBarcode(text, {
    format: "PDF417",
    scale: 3,
  });
  if (!image) throw new Error(error);
  const bytes = Buffer.from(await image.arrayBuffer());
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

type CameraWindow = Window & { showCard: (source: string | null) => Promise<void> };

/** Cambia la cámara del navegador por un lienzo donde la prueba muestra lo que quiere. */
export function installCamera(page: Page) {
  return page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext("2d");
    let card: HTMLImageElement | null = null;

    // Se redibuja siempre: un lienzo quieto no produce cuadros de video.
    setInterval(() => {
      if (!context) return;
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      if (!card) return;
      const scale = Math.min(1, 1200 / card.width, 680 / card.height);
      const width = card.width * scale;
      const height = card.height * scale;
      context.drawImage(
        card,
        (canvas.width - width) / 2,
        (canvas.height - height) / 2,
        width,
        height,
      );
    }, 100);

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => canvas.captureStream(10),
        enumerateDevices: async () => [
          { kind: "videoinput", deviceId: "prueba", label: "Cámara de prueba" },
        ],
      },
    });
    (window as unknown as CameraWindow).showCard = async (source) => {
      if (!source) {
        card = null;
        return;
      }
      const image = new Image();
      image.src = source;
      await image.decode();
      card = image;
    };
  });
}

const show = (page: Page, source: string | null) =>
  page.evaluate(
    (value) => (window as unknown as CameraWindow).showCard(value),
    source,
  );

export const showCard = async (page: Page, card: Card) =>
  show(page, await drawBarcode(card));

export const hideCard = (page: Page) => show(page, null);
