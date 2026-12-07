import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { pinLoginSchema } from "@/lib/schemas";
import { ensureDrugstoreSeeded } from "@/lib/seed-data";

export async function POST(request: Request) {
  try {
    await ensureDrugstoreSeeded();
    const body: unknown = await request.json();
    const parsed = pinLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "PIN invalide." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: { pinCode: parsed.data.pinCode, isActive: true },
      select: { id: true, name: true, role: true, establishmentId: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Code PIN incorrect." }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
