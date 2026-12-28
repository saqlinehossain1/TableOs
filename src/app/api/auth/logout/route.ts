import { NextResponse } from "next/server";
import { clearSessionCookie, endCurrentSession } from "@/lib/auth";

export async function POST() {
  await endCurrentSession();
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
