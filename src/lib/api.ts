const API_BASE = import.meta.env.VITE_API_URL || "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!isFormData && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  const text = await response.text();
  const contentType = response.headers.get("content-type") || "";
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      const trimmed = text.trimStart().toLowerCase();
      if (
        contentType.includes("text/html") ||
        trimmed.startsWith("<!doctype") ||
        trimmed.startsWith("<html")
      ) {
        throw new ApiError(
          "API endpoint returned HTML instead of JSON. Check Vercel /api routing.",
          response.status && response.status >= 400 ? response.status : 502
        );
      }
      data = { error: text };
    }
  }

  if (!response.ok) {
    const message =
      (typeof data.error === "string" && data.error) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export async function uploadAdminImage(
  file: File,
  folder: "products" | "gallery" | "general"
): Promise<{ success: boolean; url: string; path: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  return apiFetch<{ success: boolean; url: string; path: string }>(
    "/api/admin/upload",
    {
      method: "POST",
      body: formData,
    }
  );
}

export function formatInr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "₹0";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatPriceWithGst(amount: number | null | undefined): string {
  return `${formatInr(amount)} + GST`;
}
