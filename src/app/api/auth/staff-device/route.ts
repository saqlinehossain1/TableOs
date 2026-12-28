import { and, eq, gt, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { staffDevices } from "@/db/schema";
import { checkSharedLimit } from "@/lib/shared-limit";
import { readJson } from "@/lib/read-json";
import {
  deviceLabel,
  hashDeviceSecret,
  newDeviceSecret,
  readDeviceToken,
  setDeviceCookie,
} from "@/lib/staff-device";
import { getClientIp } from "@/lib/utils";
import { linkDeviceSchema } from "@/lib/validation";

/** Turns a link code from the owner's screen into a linked phone. Works once. */
export async function POST(request: Request) {
  const rate = await checkSharedLimit(
    `staff-device:${getClientIp(request.headers)}`,
    20,
    10 * 60 * 1000,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Locked for ${rate.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  const parsed = linkDeviceSchema.safeParse(await readJson(request).catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid link code" }, { status: 400 });
  }

  const now = new Date();
  const token = newDeviceSecret();
  const previousToken = await readDeviceToken();

  const linked = await getDb().transaction(async (tx) => {
    // One statement checks and uses the code, so two phones cannot share it.
    const [row] = await tx
      .update(staffDevices)
      .set({
        tokenHash: hashDeviceSecret(token),
        label: deviceLabel(request.headers.get("user-agent")),
        linkedAt: now,
        linkCodeHash: null,
        linkExpiresAt: null,
      })
      .where(
        and(
          eq(staffDevices.linkCodeHash, hashDeviceSecret(parsed.data.code)),
          isNull(staffDevices.linkedAt),
          gt(staffDevices.linkExpiresAt, now),
        ),
      )
      .returning({ id: staffDevices.id });

    // The phone belongs to one person at a time, so its old link goes.
    if (row && previousToken) {
      await tx
        .delete(staffDevices)
        .where(eq(staffDevices.tokenHash, hashDeviceSecret(previousToken)));
    }
    return row;
  });

  if (!linked) {
    return NextResponse.json(
      { error: "This link code is used or too old." },
      { status: 410 },
    );
  }

  await setDeviceCookie(token);
  return NextResponse.json({ ok: true, redirectTo: "/staff-login" });
}
