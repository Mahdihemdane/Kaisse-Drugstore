import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const orders = await prisma.order.findMany({
    where: { status: "PAID" },
    include: { payments: true },
    orderBy: { createdAt: "desc" },
  });

  const header = "Ticket;Date;HT_DT;TVA_DT;Timbre_DT;Total_TTC_DT;Paiement";
  const rows = orders.map((o) => {
    const dt = (m: number) => (m / 1000).toFixed(3).replace(".", ",");
    return [
      `#${o.orderNumber}`,
      new Date(o.createdAt).toISOString(),
      dt(o.subtotalHtMillimes),
      dt(o.taxMillimes),
      dt(o.fiscalStampMillimes),
      dt(o.totalMillimes),
      o.payments.map((p) => p.method).join("+"),
    ].join(";");
  });

  return new NextResponse("\uFEFF" + [header, ...rows].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="drugstore-ventes.csv"',
    },
  });
}
