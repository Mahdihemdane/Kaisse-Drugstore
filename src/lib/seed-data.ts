import { prisma } from "./prisma";

export async function ensureDrugstoreSeeded(): Promise<string> {
  const existing = await prisma.establishment.findFirst();
  if (existing) return existing.id;

  const est = await prisma.establishment.create({
    data: {
      name: "Para & Drugstore El Manar",
      currency: "TND",
      currencyDecimals: 3,
      fiscalStampMillimes: 1000,
      address: "Centre Commercial El Manar, Tunis",
      phone: "+216 71 880 120",
      taxId: "7741209/P/M/000",
    },
  });

  const owner = await prisma.user.create({
    data: {
      establishmentId: est.id,
      name: "Dr. Sonia (Gérante)",
      role: "OWNER",
      pinCode: "1234",
    },
  });

  await prisma.user.create({
    data: {
      establishmentId: est.id,
      name: "Mehdi (Vendeur)",
      role: "CASHIER",
      pinCode: "0000",
    },
  });

  const catPara = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Parapharmacie & Soins",
      nameAr: "شبه صيدلية وعناية",
      nameEn: "Parapharmacy",
      color: "#0284c7",
      sortOrder: 1,
      taxRateBps: 700,
    },
  });

  const catFirstAid = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Premiers Secours",
      nameAr: "إسعافات أولية",
      nameEn: "First Aid",
      color: "#dc2626",
      sortOrder: 2,
      taxRateBps: 700,
    },
  });

  const catCosmetics = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Cosmétique & Hygiène",
      nameAr: "تجميل ونظافة",
      nameEn: "Cosmetics & Hygiene",
      color: "#db2777",
      sortOrder: 3,
      taxRateBps: 1900,
    },
  });

  const catDrinks = await prisma.category.create({
    data: {
      establishmentId: est.id,
      nameFr: "Boissons & Snacks",
      nameAr: "مشروبات ووجبات خفيفة",
      nameEn: "Drinks & Snacks",
      color: "#059669",
      sortOrder: 4,
      taxRateBps: 1900,
    },
  });

  const now = new Date();
  const in12Days = new Date(now.getTime() + 12 * 86400000);
  const in25Days = new Date(now.getTime() + 25 * 86400000);
  const in180Days = new Date(now.getTime() + 180 * 86400000);

  const vitaminC = await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catPara.id,
      barcode: "6191001001001",
      nameFr: "Vitamine C 1000mg (20 cp)",
      nameAr: "فيتامين سي 1000 مغ",
      nameEn: "Vitamin C 1000mg",
      priceMillimes: 12500,
      taxRateBps: 700,
      stockQuantity: 18,
      lowStockThreshold: 8,
      batchNumber: "LOT-VC-09",
      expiryDate: in25Days, // Alerte péremption < 30j
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catPara.id,
      barcode: "6191001001002",
      nameFr: "Magnésium B6 (30 gél)",
      nameAr: "مغنيسيوم ب6",
      nameEn: "Magnesium B6",
      priceMillimes: 18900,
      taxRateBps: 700,
      stockQuantity: 4, // Alerte stock bas
      lowStockThreshold: 8,
      batchNumber: "LOT-MG-21",
      expiryDate: in180Days,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catFirstAid.id,
      barcode: "6191002001001",
      nameFr: "Gel Hydroalcoolique 100ml",
      nameAr: "معقم يدين 100 مل",
      nameEn: "Hand Sanitizer 100ml",
      priceMillimes: 4500,
      taxRateBps: 700,
      stockQuantity: 42,
      lowStockThreshold: 10,
      batchNumber: "LOT-GH-14",
      expiryDate: in180Days,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catFirstAid.id,
      barcode: "6191002001002",
      nameFr: "Pansements Boîte x20",
      nameAr: "ضمادات طبية 20 قطعة",
      nameEn: "Adhesive Bandages x20",
      priceMillimes: 3800,
      taxRateBps: 700,
      stockQuantity: 25,
      lowStockThreshold: 8,
      batchNumber: "LOT-PN-02",
      expiryDate: in180Days,
    },
  });

  const sunscreen = await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catCosmetics.id,
      barcode: "6191003001001",
      nameFr: "Écran Solaire SPF 50+",
      nameAr: "واقي شمس SPF 50+",
      nameEn: "Sunscreen SPF 50+",
      priceMillimes: 44900,
      taxRateBps: 1900,
      stockQuantity: 11,
      lowStockThreshold: 5,
      batchNumber: "LOT-ES-04",
      expiryDate: in180Days,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catCosmetics.id,
      barcode: "6191003001002",
      nameFr: "Baume Lèvres Hydratant",
      nameAr: "مرطب شفاه",
      nameEn: "Lip Balm",
      priceMillimes: 9200,
      taxRateBps: 1900,
      stockQuantity: 5,
      lowStockThreshold: 8,
      batchNumber: "LOT-BL-11",
      expiryDate: in180Days,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catDrinks.id,
      barcode: "6191004001001",
      nameFr: "Eau Minérale 1.5L",
      nameAr: "ماء معدني 1.5 لتر",
      nameEn: "Mineral Water 1.5L",
      priceMillimes: 1200,
      taxRateBps: 1900,
      stockQuantity: 60,
      lowStockThreshold: 15,
      batchNumber: "LOT-EAU-07",
      expiryDate: in180Days,
    },
  });

  await prisma.product.create({
    data: {
      establishmentId: est.id,
      categoryId: catDrinks.id,
      barcode: "6191004001002",
      nameFr: "Barre Protéinée Chocolat",
      nameAr: "لوح بروتين شوكولاتة",
      nameEn: "Protein Bar Chocolate",
      priceMillimes: 6500,
      taxRateBps: 1900,
      stockQuantity: 9,
      lowStockThreshold: 10,
      batchNumber: "LOT-BP-03",
      expiryDate: in12Days, // Alerte péremption urgente < 15j
    },
  });

  // Commande de démonstration
  await prisma.order.create({
    data: {
      establishmentId: est.id,
      userId: owner.id,
      clientOrderId: "22222222-2222-4222-8222-222222222201",
      orderNumber: 5001,
      status: "PAID",
      subtotalHtMillimes: 49413,
      taxMillimes: 7987,
      totalMillimes: 57400,
      items: {
        create: [
          {
            productId: vitaminC.id,
            productNameSnapshot: "Vitamine C 1000mg (20 cp)",
            barcodeSnapshot: vitaminC.barcode,
            quantity: 1,
            unitPriceMillimes: 12500,
            taxRateBps: 700,
            lineTotalMillimes: 12500,
          },
          {
            productId: sunscreen.id,
            productNameSnapshot: "Écran Solaire SPF 50+",
            barcodeSnapshot: sunscreen.barcode,
            quantity: 1,
            unitPriceMillimes: 44900,
            taxRateBps: 1900,
            lineTotalMillimes: 44900,
          },
        ],
      },
      payments: {
        create: {
          method: "CARD_TPE",
          amountMillimes: 57400,
        },
      },
    },
  });

  return est.id;
}
