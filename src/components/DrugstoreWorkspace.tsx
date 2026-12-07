"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Barcode,
  CalendarClock,
  CreditCard,
  Download,
  LayoutDashboard,
  LogOut,
  Minus,
  Package,
  Plus,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import {
  calculateCashChange,
  calculateDrugstoreTotals,
  daysUntilExpiry,
  formatMoney,
} from "@/lib/drugstore-math";

interface DrugUser {
  id: string;
  name: string;
  role: string;
  establishmentId: string;
}

interface Establishment {
  id: string;
  name: string;
  currency: string;
  currencyDecimals: number;
  fiscalStampMillimes: number;
  address: string;
  phone: string;
  taxId: string;
}

interface Category {
  id: string;
  nameFr: string;
  nameAr: string;
  color: string;
}

interface Product {
  id: string;
  categoryId: string;
  barcode: string;
  nameFr: string;
  nameAr: string;
  priceMillimes: number;
  taxRateBps: number;
  stockQuantity: number;
  lowStockThreshold: number;
  batchNumber: string;
  expiryDate: string | null;
}

interface CartLine {
  productId: string;
  barcode: string;
  name: string;
  unitPriceMillimes: number;
  taxRateBps: number;
  quantity: number;
}

interface DashboardData {
  kpis: {
    totalRevenueMillimes: number;
    totalOrders: number;
    avgBasketMillimes: number;
    expiringCount: number;
    lowStockCount: number;
  };
  expiringAlerts: {
    id: string;
    nameFr: string;
    barcode: string;
    batchNumber: string;
    stockQuantity: number;
    daysLeft: number | null;
  }[];
  lowStockAlerts: {
    id: string;
    nameFr: string;
    stockQuantity: number;
    lowStockThreshold: number;
  }[];
}

export function DrugstoreWorkspace() {
  const [user, setUser] = useState<DrugUser | null>(null);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [rtl, setRtl] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [tab, setTab] = useState<"POS" | "DASHBOARD">("POS");

  const [est, setEst] = useState<Establishment | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);

  const [selectedCat, setSelectedCat] = useState<string>("ALL");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [includeStamp, setIncludeStamp] = useState(false);
  const [payMethod, setPayMethod] = useState<"CASH" | "CARD_TPE">("CASH");
  const [tenderedDt, setTenderedDt] = useState("");
  const [receiptNumber, setReceiptNumber] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    const res = await fetch("/api/bootstrap");
    if (res.ok) {
      const data = (await res.json()) as {
        establishment: Establishment;
        categories: Category[];
        products: Product[];
      };
      setEst(data.establishment);
      setCategories(data.categories);
      setProducts(data.products);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    if (res.ok) {
      setDashboard((await res.json()) as DashboardData);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (tab === "DASHBOARD") {
      void loadDashboard();
    }
  }, [tab, loadDashboard]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((c) => (c === msg ? null : c)), 2500);
  }

  async function loginWithPin(code: string) {
    setPinError(null);
    const res = await fetch("/api/auth/pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinCode: code }),
    });
    const data = (await res.json()) as { user?: DrugUser; error?: string };
    if (!res.ok || !data.user) {
      setPinError(data.error ?? "PIN invalide");
      setPinInput("");
      return;
    }
    setUser(data.user);
  }

  function addToCart(product: Product) {
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        const curr = next[idx];
        if (curr) next[idx] = { ...curr, quantity: curr.quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          barcode: product.barcode,
          name: rtl ? product.nameAr : product.nameFr,
          unitPriceMillimes: product.priceMillimes,
          taxRateBps: product.taxRateBps,
          quantity: 1,
        },
      ];
    });
  }

  function handleBarcodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const found = products.find((p) => p.barcode === code);
    if (!found) {
      notify(`Code-barres introuvable : ${code}`);
      return;
    }
    addToCart(found);
    setBarcodeInput("");
    notify(`Scanné : ${found.nameFr}`);
  }

  const totals = useMemo(() => {
    return calculateDrugstoreTotals(
      cart.map((c) => ({
        productId: c.productId,
        quantity: c.quantity,
        unitPriceMillimes: c.unitPriceMillimes,
        taxRateBps: c.taxRateBps,
      })),
      discountPct,
      includeStamp,
      est?.fiscalStampMillimes ?? 1000
    );
  }, [cart, discountPct, includeStamp, est]);

  const tenderedMillimes = useMemo(() => {
    const val = parseFloat(tenderedDt.replace(",", "."));
    return Number.isNaN(val) || val <= 0
      ? totals.totalToPayMillimes
      : Math.round(val * 1000);
  }, [tenderedDt, totals.totalToPayMillimes]);

  const cashChange = useMemo(
    () => calculateCashChange(totals.totalToPayMillimes, tenderedMillimes),
    [totals.totalToPayMillimes, tenderedMillimes]
  );

  async function submitSale() {
    if (!est || cart.length === 0) return;
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientOrderId: crypto.randomUUID(),
        establishmentId: est.id,
        userId: user?.id,
        discountPct,
        includeFiscalStamp: includeStamp,
        items: cart.map((c) => ({
          productId: c.productId,
          productNameSnapshot: c.name,
          barcodeSnapshot: c.barcode,
          quantity: c.quantity,
          unitPriceMillimes: c.unitPriceMillimes,
          taxRateBps: c.taxRateBps,
        })),
        payments: [
          {
            method: payMethod,
            amountMillimes: totals.totalToPayMillimes,
            tenderedMillimes:
              payMethod === "CASH" ? tenderedMillimes : totals.totalToPayMillimes,
            changeMillimes: payMethod === "CASH" ? cashChange.changeMillimes : 0,
          },
        ],
      }),
    });

    if (res.ok) {
      const json = (await res.json()) as { order: { orderNumber: number } };
      setReceiptNumber(json.order.orderNumber);
      await loadBootstrap();
    }
  }

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCat !== "ALL" && p.categoryId !== selectedCat) return false;
      if (!q) return true;
      return (
        p.nameFr.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.barcode.includes(q)
      );
    });
  }, [products, selectedCat, searchQuery]);

  if (!user) {
    return (
      <div
        dir={rtl ? "rtl" : "ltr"}
        className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-950"
      >
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-600 text-white">
              <Package className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-bold">
              {est?.name ?? "Para & Drugstore POS"}
            </h1>
            <p className="text-xs text-slate-500">Code PIN à 4 chiffres</p>
          </div>
          {pinError && (
            <p className="mb-3 rounded-lg bg-red-50 p-2 text-center text-xs font-semibold text-red-700">
              {pinError}
            </p>
          )}
          <input
            type="password"
            maxLength={4}
            value={pinInput}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              setPinInput(v);
              if (v.length === 4) void loginWithPin(v);
            }}
            placeholder="••••"
            className="mb-4 h-12 w-full rounded-xl border border-slate-300 text-center text-2xl font-bold tracking-widest dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void loginWithPin("1234")}
              className="rounded-xl bg-sky-50 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-100 dark:bg-sky-950 dark:text-sky-300"
            >
              Dr. Sonia · 1234
            </button>
            <button
              type="button"
              onClick={() => void loginWithPin("0000")}
              className="rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              Mehdi · 0000
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 font-bold text-white">
            D
          </div>
          <div>
            <p className="text-sm font-bold">{est?.name}</p>
            <p className="text-xs text-slate-500">{user.name}</p>
          </div>
          <nav className="ms-2 flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab("POS")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "POS"
                  ? "bg-white text-sky-700 shadow dark:bg-slate-900 dark:text-sky-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Caisse & Scan
            </button>
            <button
              type="button"
              onClick={() => setTab("DASHBOARD")}
              className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                tab === "DASHBOARD"
                  ? "bg-white text-sky-700 shadow dark:bg-slate-900 dark:text-sky-400"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Stock & Stats
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRtl((r) => !r)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold dark:border-slate-700"
          >
            {rtl ? "FR" : "عربي RTL"}
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button
            type="button"
            onClick={() => setUser(null)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 dark:border-slate-700"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-4 end-4 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      )}

      {tab === "DASHBOARD" && dashboard && (
        <main className="mx-auto w-full max-w-6xl space-y-5 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Pilotage Drugstore & Péremptions</h2>
            <a
              href="/api/dashboard/export"
              className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
            >
              <Download className="h-4 w-4" />
              Exporter CSV (Excel)
            </a>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Chiffre d&apos;affaires</p>
              <p className="mt-1 text-2xl font-extrabold text-sky-600">
                {formatMoney(dashboard.kpis.totalRevenueMillimes)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Ventes</p>
              <p className="mt-1 text-2xl font-extrabold">
                {dashboard.kpis.totalOrders}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Alertes Péremption (&lt; 30j)</p>
              <p className="mt-1 text-2xl font-extrabold text-red-600">
                {dashboard.kpis.expiringCount}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Stock bas</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">
                {dashboard.kpis.lowStockCount}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-red-600">
                <CalendarClock className="h-4 w-4" />
                Lots proches de la date d&apos;expiration
              </h3>
              <div className="space-y-2">
                {dashboard.expiringAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-red-50 px-3 py-2 text-xs dark:bg-red-950/40"
                  >
                    <div>
                      <p className="font-bold">{item.nameFr}</p>
                      <p className="text-slate-500">
                        {item.batchNumber} · EAN {item.barcode}
                      </p>
                    </div>
                    <span className="rounded-full bg-red-200 px-2.5 py-0.5 font-bold text-red-900">
                      J-{item.daysLeft}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-600">
                <AlertTriangle className="h-4 w-4" />
                Alertes réapprovisionnement
              </h3>
              <div className="space-y-2">
                {dashboard.lowStockAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2 text-xs dark:bg-amber-950/40"
                  >
                    <span className="font-bold">{item.nameFr}</span>
                    <span className="font-bold text-amber-800">
                      Reste {item.stockQuantity} / seuil {item.lowStockThreshold}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      )}

      {tab === "POS" && (
        <main className="grid flex-1 grid-cols-1 lg:grid-cols-12">
          <section className="p-4 lg:col-span-8">
            {/* Barre Scanner code-barres + Recherche */}
            <div className="mb-4 grid gap-2 sm:grid-cols-2">
              <form onSubmit={handleBarcodeSubmit} className="relative flex gap-2">
                <Barcode className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-600" />
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scanner EAN-13 (ex: 6191001001001) + Entrée"
                  className="h-11 flex-1 rounded-xl border border-sky-300 bg-white ps-9 pe-3 text-sm outline-none focus:border-sky-600 dark:border-sky-800 dark:bg-slate-900"
                />
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-sky-600 px-4 text-xs font-bold text-white"
                >
                  Scan
                </button>
              </form>

              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher produit ou code-barres..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white ps-9 pe-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            {/* Catégories */}
            <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCat("ALL")}
                className={`h-10 shrink-0 rounded-xl px-4 text-xs font-bold ${
                  selectedCat === "ALL"
                    ? "bg-slate-900 text-white dark:bg-sky-600"
                    : "border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                Tout
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  style={{
                    backgroundColor: selectedCat === cat.id ? cat.color : undefined,
                  }}
                  className={`h-10 shrink-0 rounded-xl px-4 text-xs font-bold ${
                    selectedCat === cat.id
                      ? "text-white"
                      : "border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  {rtl ? cat.nameAr : cat.nameFr}
                </button>
              ))}
            </div>

            {/* Grille produits */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((p) => {
                const daysLeft = daysUntilExpiry(p.expiryDate);
                const expiringSoon = daysLeft !== null && daysLeft <= 30;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addToCart(p)}
                    className="flex min-h-[115px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3 text-start shadow-sm transition active:scale-[0.97] hover:border-sky-500 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <p className="text-sm font-bold leading-snug">
                        {rtl ? p.nameAr : p.nameFr}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-400">
                        {p.barcode} · {p.batchNumber}
                      </p>
                    </div>
                    <div className="mt-2 flex w-full items-center justify-between">
                      <span className="text-base font-extrabold text-sky-600">
                        {formatMoney(p.priceMillimes)}
                      </span>
                      <div className="flex gap-1">
                        {expiringSoon && (
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                            J-{daysLeft}
                          </span>
                        )}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          x{p.stockQuantity}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Panier & Encaissement */}
          <aside className="flex flex-col justify-between border-t border-slate-200 bg-white p-4 lg:col-span-4 lg:border-s lg:border-t-0 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                <h2 className="font-bold">Ticket en cours</h2>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="flex items-center gap-1 text-xs font-semibold text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Vider
                  </button>
                )}
              </div>

              <div className="max-h-[34vh] space-y-2 overflow-y-auto">
                {cart.map((line) => (
                  <div
                    key={line.productId}
                    className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 text-sm dark:bg-slate-800"
                  >
                    <div>
                      <p className="font-bold">{line.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatMoney(line.unitPriceMillimes * line.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev
                              .map((l) =>
                                l.productId === line.productId
                                  ? { ...l, quantity: l.quantity - 1 }
                                  : l
                              )
                              .filter((l) => l.quantity > 0)
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center font-bold">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((l) =>
                              l.productId === line.productId
                                ? { ...l, quantity: l.quantity + 1 }
                                : l
                            )
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span>Remise :</span>
                <div className="flex gap-1">
                  {[0, 5, 10].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPct(pct)}
                      className={`rounded px-2 py-1 font-bold ${
                        discountPct === pct
                          ? "bg-sky-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800"
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between text-xs font-medium">
                <span>Timbre fiscal (1,000 DT)</span>
                <input
                  type="checkbox"
                  checked={includeStamp}
                  onChange={(e) => setIncludeStamp(e.target.checked)}
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayMethod("CASH")}
                  className={`h-9 rounded-lg text-xs font-bold ${
                    payMethod === "CASH"
                      ? "bg-sky-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800"
                  }`}
                >
                  Espèces
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("CARD_TPE")}
                  className={`h-9 rounded-lg text-xs font-bold ${
                    payMethod === "CARD_TPE"
                      ? "bg-sky-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800"
                  }`}
                >
                  Carte TPE
                </button>
              </div>

              {payMethod === "CASH" && (
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    value={tenderedDt}
                    onChange={(e) => setTenderedDt(e.target.value)}
                    placeholder="Reçu (DT)"
                    className="h-9 w-28 rounded-lg border border-slate-300 px-2 font-bold dark:border-slate-700 dark:bg-slate-800"
                  />
                  <span className="font-bold text-emerald-600">
                    Rendu : {formatMoney(cashChange.changeMillimes)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-lg font-extrabold">
                <span>TOTAL TTC</span>
                <span className="text-sky-600">
                  {formatMoney(totals.totalToPayMillimes)}
                </span>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || (payMethod === "CASH" && !cashChange.isEnough)}
                onClick={() => void submitSale()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 font-bold text-white shadow hover:bg-sky-700 disabled:opacity-40"
              >
                <CreditCard className="h-5 w-5" />
                Encaisser
              </button>
            </div>
          </aside>
        </main>
      )}

      {/* Modale Ticket 80mm */}
      {receiptNumber !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div
              id="drugstore-receipt"
              className="mb-4 rounded border border-dashed border-slate-300 bg-white p-3 font-mono text-xs text-black"
            >
              <p className="text-center font-bold">{est?.name}</p>
              <p className="text-center">TICKET #{receiptNumber}</p>
              <hr className="my-2 border-dashed" />
              {cart.map((c) => (
                <div key={c.productId} className="flex justify-between">
                  <span>
                    {c.quantity}x {c.name}
                  </span>
                  <span>{formatMoney(c.unitPriceMillimes * c.quantity)}</span>
                </div>
              ))}
              <hr className="my-2 border-dashed" />
              <div className="flex justify-between font-bold">
                <span>TOTAL TTC</span>
                <span>{formatMoney(totals.totalToPayMillimes)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex h-10 items-center justify-center gap-1 rounded-xl border border-slate-300 text-xs font-bold"
              >
                <Printer className="h-4 w-4" />
                Imprimer
              </button>
              <button
                type="button"
                onClick={() => {
                  setReceiptNumber(null);
                  setCart([]);
                  setTenderedDt("");
                }}
                className="h-10 rounded-xl bg-sky-600 text-xs font-bold text-white"
              >
                Nouvelle vente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
