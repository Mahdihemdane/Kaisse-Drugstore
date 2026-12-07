import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDrugstoreSeeded } from "@/lib/seed-data";

export async function GET() {
  try {
    const establishmentId = await ensureDrugstoreSeeded();
    const [establishment, categories, products] = await Promise.all([
      prisma.establishment.findUnique({ where: { id: establishmentId } }),
      prisma.category.findMany({
        where: { establishmentId },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.product.findMany({
        where: { establishmentId },
        orderBy: { nameFr: "asc" },
      }),
    ]);
    return NextResponse.json({ establishment, categories, products });
  } catch {
    return NextResponse.json({ error: "Erreur bootstrap." }, { status: 500 });
  }
}
