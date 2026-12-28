import { NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/auth";
import { addDemo, deleteDemo, readDemo } from "@/lib/demo-restaurant";

async function superAdminId() {
  const session = await getVerifiedSession();
  return session?.kind === "SUPER_ADMIN" ? session.account.id : null;
}
const forbidden = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });

const answerDemo = async (status = 200) =>
  NextResponse.json(
    { demo: await readDemo() },
    // It holds sign-in details.
    { status, headers: { "Cache-Control": "no-store" } },
  );

export async function GET() {
  return (await superAdminId()) ? answerDemo() : forbidden();
}

export async function POST() {
  const id = await superAdminId();
  if (!id) return forbidden();
  if (await addDemo(id)) return answerDemo(201);
  return NextResponse.json({ error: "There already is a demo restaurant." }, { status: 409 });
}

export async function DELETE() {
  const id = await superAdminId();
  if (!id) return forbidden();
  if (await deleteDemo(id)) return NextResponse.json({ ok: true });
  return NextResponse.json({ error: "There is no demo restaurant." }, { status: 404 });
}
