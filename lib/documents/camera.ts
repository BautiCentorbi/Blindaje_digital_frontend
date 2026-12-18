// El puesto puede usar la frontal; la guardia, en el mismo teléfono, necesita la trasera.
const getStorageKey = (includeFront: boolean) =>
  includeFront ? "blindaje-digital-station-camera" : "blindaje-digital-camera";
// Con algo de zoom el DNI se lee desde más lejos, donde el teléfono sí enfoca.
const INITIAL_ZOOM = 1.5;

type Range = { min: number; max: number; step: number };

/** Enfoque y zoom todavía no figuran en los tipos de TypeScript. */
type CameraCapabilities = MediaTrackCapabilities & {
  focusMode?: string[];
  zoom?: Range;
};
type CameraSettings = { focusMode?: string; zoom?: number };

export type OpenCamera = {
  stream: MediaStream;
  /** Para poder cambiar: las traseras del teléfono, o todas si se pidió. */
  cameraIds: string[];
  cameraId: string;
  /** Vacío si la cámara no permite zoom. */
  zoom: (Range & { value: number }) | null;
};

const getTrack = (stream: MediaStream) => stream.getVideoTracks()[0];

const getCapabilities = (stream: MediaStream): CameraCapabilities =>
  getTrack(stream).getCapabilities?.() ?? {};

const isFront = (stream: MediaStream) =>
  getTrack(stream).getSettings().facingMode === "user";

const canFocus = (stream: MediaStream) =>
  getCapabilities(stream).focusMode?.includes("continuous") ?? false;

export const stopCamera = (stream?: MediaStream) =>
  stream?.getTracks().forEach((track) => track.stop());

const requestStream = (camera: MediaTrackConstraints) =>
  navigator.mediaDevices.getUserMedia({
    video: { ...camera, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });

const requestById = (id: string) => requestStream({ deviceId: { exact: id } });
const requestDefault = () => requestStream({ facingMode: "environment" });

/** Los nombres de las cámaras recién se ven después de dar permiso. */
async function listCameras(includeFront = false) {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cameras = devices.filter(({ kind }) => kind === "videoinput");
  const back = includeFront ? [] : cameras.filter(({ label }) =>
    /back|rear|trasera|posterior/i.test(label),
  );
  return (back.length > 0 ? back : cameras).map(({ deviceId }) => deviceId);
}

async function apply(stream: MediaStream, settings: CameraSettings) {
  try {
    await getTrack(stream).applyConstraints({
      advanced: [settings as MediaTrackConstraintSet],
    });
  } catch (cause) {
    // Es una mejora: si el teléfono no la acepta, la cámara sigue andando.
    console.warn(cause);
  }
}

export const setZoom = (stream: MediaStream, zoom: number) =>
  apply(stream, { zoom });

/** Recuerda la cámara que funcionó mejor en este dispositivo. */
export const rememberCamera = (id: string, includeFront = false) =>
  localStorage.setItem(getStorageKey(includeFront), id);

/** El navegador puede entregar la gran angular, que no enfoca de cerca: busca otra que sí. */
async function findFocusingCamera() {
  const first = await requestDefault();
  if (canFocus(first)) return first;

  const current = getTrack(first).getSettings().deviceId;
  const others = (await listCameras()).filter((id) => id !== current);
  if (others.length === 0) return first;

  // Muchos teléfonos no permiten tener dos cámaras abiertas a la vez.
  stopCamera(first);
  for (const id of others) {
    const stream = await requestById(id).catch(() => null);
    if (stream && canFocus(stream)) return stream;
    stopCamera(stream ?? undefined);
  }
  return requestDefault();
}

export async function openCamera(
  requestedId?: string,
  includeFront = false,
): Promise<OpenCamera> {
  const id = requestedId ?? localStorage.getItem(getStorageKey(includeFront));
  let stream = id
    ? await requestById(id).catch(findFocusingCamera)
    : await findFocusingCamera();
  // Una frontal recordada de antes: solo vale si la acaban de elegir.
  if (id && !requestedId && !includeFront && isFront(stream)) {
    stopCamera(stream);
    stream = await findFocusingCamera();
  }

  if (canFocus(stream)) await apply(stream, { focusMode: "continuous" });

  const range = getCapabilities(stream).zoom;
  const value = range
    ? Math.min(Math.max(INITIAL_ZOOM, range.min), range.max)
    : 1;
  if (range) await setZoom(stream, value);

  return {
    stream,
    cameraIds: await listCameras(includeFront),
    cameraId: getTrack(stream).getSettings().deviceId ?? "",
    zoom: range && range.max > range.min ? { ...range, value } : null,
  };
}
