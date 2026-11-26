import crypto from "node:crypto";

export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

export function generateFileToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function isAllowedAttachmentMime(mime: string): boolean {
  return ALLOWED_ATTACHMENT_TYPES.has(mime.toLowerCase());
}
