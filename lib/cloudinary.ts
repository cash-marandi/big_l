// Cloudinary uploads via the signed REST API (no SDK dependency).
// Falls back gracefully if keys are not configured.

import crypto from "crypto";

export function cloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export interface CloudUploadResult {
  url: string;
  bytes: number;
  format: string;
}

export async function uploadToCloudinary(file: File): Promise<CloudUploadResult> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const secret = process.env.CLOUDINARY_API_SECRET!;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHash("sha1")
    .update("timestamp=" + timestamp + secret)
    .digest("hex");

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`,
    { method: "POST", body: form }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = (await res.json()) as { secure_url: string; bytes: number; format: string };
  return { url: data.secure_url, bytes: data.bytes || 0, format: data.format || "" };
}