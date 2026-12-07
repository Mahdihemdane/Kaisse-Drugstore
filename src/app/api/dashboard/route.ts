import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDrugstoreSeeded } from "@/lib/seed-data";
import { daysUntilExpiry } from "@/lib/drugstore-math";

export async function GET() {
  try {
    const establishmentId = await ensureDrugstoreSeeded();
    const [orders, products] = await Promise.all([
      prisma.order.findMany({
        where: { establishmentId, status: "PAID" },
        include: { items: true, payments: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.product.findMany({
        where: { establishmentId },
        orderBy: { expiryDate: "asc" },
      }),
    ]);

    const totalRevenueMillimes = orders.reduce((s, o) => s + o.totalMillimes, 0);
    const totalOrders = orders.length;
    const avgBasketMillimes =
      totalOrders > 0 ? Math.round(totalRevenueMillimes / totalOrders) : 0;

    const expiringAlerts = products
      .map((p) => ({
        id: p.id,
        nameFr: p.nameFr,
        barcode: p.barcode,
        batchNumber: p.batchNumber,
        stockQuantity: p.stockQuantity,
        daysLeft: daysUntilExpiry(p.expiryDate),
      }))
      .filter((p) => p.daysLeft !== null && p.daysLeft <= 30);

    const lowStockAlerts = products.filter(
      (p) => p.stockQuantity <= p.lowStockThreshold
    );

    return NextResponse.json({
      kpis: {
        totalRevenueMillimes,
        totalOrders,
        avgBasketMillimes,
        expiringCount: expiringAlerts.length,
        lowStockCount: lowStockAlerts.length,
      },
      expiringAlerts,
      lowStockAlerts,
    });
  } catch {
    return NextResponse.json({ error: "Erreur dashboard." }, { status: 500 });
  }
}
