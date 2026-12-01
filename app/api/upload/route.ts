import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { requireUser } from "@/lib/auth";
import { apiError } from "@/lib/server";
import { cloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (cloudinaryConfigured()) {
      try {
        const up = await uploadToCloudinary(file);
        return NextResponse.json({
          name: file.name,
          path: up.url,
          size: up.bytes,
          mimeType: file.type || "application/octet-stream",
          provider: "cloudinary",
        });
      } catch (e) {
        console.error("[cloudinary]", e);
      }
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const originalName = file.name || "upload";
    const ext = path.extname(originalName).toLowerCase();
    const safeName = `${randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(UPLOAD_DIR, safeName), buffer);

    return NextResponse.json({
      name: originalName,
      storedName: safeName,
      path: `/api/files/${safeName}`,
      size: buffer.length,
      mimeType: file.type || "application/octet-stream",
      provider: "local",
    });
  } catch (e) {
    return apiError(e);
  }
}