import { api } from "./api";

const MAX_BYTES = 8 * 1024 * 1024;

/** Checks a chosen file. Pictures are made smaller, so uploads stay quick on a slow connection. Throws a message to show. */
export async function prepareFile(file: File, kind: "PHOTO" | "CONSENT"): Promise<Blob> {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf) {
    if (kind === "PHOTO") throw new Error("Please choose a picture for the patient photo, not a PDF.");
    if (file.size > MAX_BYTES) throw new Error("This PDF is too big. Please use a file under 8 MB.");
    return file;
  }
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error(kind === "PHOTO" ? "This file can't be opened. Please choose a JPG or PNG photo." : "This file can't be opened. Please choose a JPG or PNG photo, or a PDF."); }
  const scale = Math.min(1, (kind === "PHOTO" ? 800 : 2000) / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // see-through pictures would turn black as JPG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("This photo could not be read. Please try another one.");
  return blob;
}

/** POST /api/patients/:id/files. `file` must come from prepareFile. */
export const uploadPatientFile = (patientId: string, kind: "PHOTO" | "CONSENT", file: Blob, title?: string) =>
  api<{ id: string; url: string }>(`/patients/${patientId}/files?${new URLSearchParams({ kind, ...(title ? { title } : {}) })}`, {
    method: "POST", body: file, headers: { "Content-Type": "application/octet-stream" },
  });
