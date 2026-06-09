import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.env.CDCS_STORAGE_DIR || "./storage";
const FILES_DIR = path.join(ROOT, "files");

export async function ensureStorage() {
  await fs.mkdir(FILES_DIR, { recursive: true });
}

export async function saveFile(buffer: Buffer, originalName: string) {
  await ensureStorage();
  const ext = path.extname(originalName) || "";
  const id = crypto.randomBytes(16).toString("hex");
  const sub = id.slice(0, 2);
  const dir = path.join(FILES_DIR, sub);
  await fs.mkdir(dir, { recursive: true });
  const filename = `${id}${ext}`;
  const fullPath = path.join(dir, filename);
  await fs.writeFile(fullPath, buffer);
  const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
  // Return path RELATIVE to storage root so it remains portable
  const relative = path.relative(ROOT, fullPath).split(path.sep).join("/");
  return { relativePath: relative, checksum, size: buffer.byteLength };
}

export async function readFile(relativePath: string) {
  const fullPath = path.join(ROOT, relativePath);
  return fs.readFile(fullPath);
}

export async function deleteFile(relativePath: string) {
  try {
    const fullPath = path.join(ROOT, relativePath);
    await fs.unlink(fullPath);
  } catch {
    // ignore
  }
}

export function storageInfo() {
  return { root: path.resolve(ROOT), filesDir: path.resolve(FILES_DIR) };
}
