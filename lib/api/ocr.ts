const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export type OcrResult = {
  id: number;
  dni: string | null;
  nombre: string | null;
  apellido: string | null;
  extractedText: string;
};

export async function scanDocument(
  image: Blob,
  propertyId: string,
): Promise<OcrResult> {
  const form = new FormData();
  form.append("imagen", image, "scan.png");
  form.append("propertyId", propertyId);

  // Do NOT set Content-Type — browser sets multipart/form-data + boundary automatically
  const res = await fetch(`${BASE}/api/ocr/scan`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) throw new Error(`OCR ${res.status}`);
  return res.json();
}
