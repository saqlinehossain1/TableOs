import { randomBytes } from "crypto";

export function generateTableQrToken(): string {
  // 12 random bytes => 16-char base64url token prefixed with tb_ (unguessable).
  return `tb_${randomBytes(12).toString("base64url")}`;
}

export function generateSessionToken(): string {
  return `ses_${randomBytes(16).toString("base64url")}`;
}
