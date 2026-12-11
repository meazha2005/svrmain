import { env } from "../config/env.js";
import { AppError } from "../middleware/security.js";

export type UploadFolder = "products" | "gallery" | "general";

export interface PhpUploadResponse {
  success: boolean;
  url: string;
  path: string;
  filename: string;
  folder: string;
  mime: string;
  size: number;
}

export async function uploadToPhpStorage(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder: UploadFolder = "general"
): Promise<PhpUploadResponse> {
  if (!env.PHP_STORAGE_URL) {
    throw new AppError("PHP_STORAGE_URL is not configured on the server.", 500);
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  formData.append("file", blob, originalName || "image.png");
  formData.append("folder", folder);

  const headers: Record<string, string> = {};
  if (env.PHP_STORAGE_SECRET) {
    headers["X-Storage-Secret"] = env.PHP_STORAGE_SECRET;
  }

  let response: Response;
  try {
    response = await fetch(env.PHP_STORAGE_URL, {
      method: "POST",
      headers,
      body: formData,
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    throw new AppError(
      `Failed to connect to image storage (${env.PHP_STORAGE_URL}): ${
        err instanceof Error ? err.message : "Network error"
      }`,
      502
    );
  }

  const rawText = await response.text();
  let data: Partial<PhpUploadResponse> & { error?: string } = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new AppError(
      `PHP storage returned HTTP ${response.status} (expected JSON from ${env.PHP_STORAGE_URL}). Ensure php-storage/upload.php is deployed.`,
      502
    );
  }

  if (!response.ok || !data.success || !data.url) {
    throw new AppError(
      data.error || `Image upload failed with status ${response.status}`,
      response.status >= 400 && response.status < 500 ? response.status : 502
    );
  }

  return data as PhpUploadResponse;
}

export async function deleteFromPhpStorage(fileUrlOrPath: string): Promise<boolean> {
  if (!env.PHP_STORAGE_DELETE_URL || !fileUrlOrPath) {
    return false;
  }

  // Only attempt remote deletion for URLs pointing to our configured storage host or uploads/ path
  const isStorageFile =
    fileUrlOrPath.includes("/uploads/") || fileUrlOrPath.startsWith("uploads/");
  if (!isStorageFile) {
    return false;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (env.PHP_STORAGE_SECRET) {
    headers["X-Storage-Secret"] = env.PHP_STORAGE_SECRET;
  }

  try {
    const response = await fetch(env.PHP_STORAGE_DELETE_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ url: fileUrlOrPath }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return false;
    const json = (await response.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}
