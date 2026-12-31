import { isArabic, t, tx } from "../i18n";

export const PRODUCT_NAME = "Keychain Power Bank";

export const PRODUCT_DESCRIPTION =
  "A pocket-sized power bank with built-in Lightning and USB-C cables, a keyring loop for your keys or bag, and an LED flashlight.";

export const FALLBACK_VARIANTS = [
  { variantID: 0, color: "Black", capacity: "2000 mAh", priceUSD: 24.99, priceGBP: 19.99, stock: 7 },
  { variantID: 0, color: "White", capacity: "2000 mAh", priceUSD: 24.99, priceGBP: 19.99, stock: 7 },
  { variantID: 0, color: "Black", capacity: "4000 mAh", priceUSD: 29.99, priceGBP: 27.99, stock: 7 },
  { variantID: 0, color: "White", capacity: "4000 mAh", priceUSD: 29.99, priceGBP: 27.99, stock: 7 },
];

export const MINI_PRODUCT_NAME = "Mini Power Bank";

export const MINI_PRODUCT_DESCRIPTION =
  "A tiny 1500mAh emergency keychain charger with a built-in cable. Hang it on your keys or bag. Ready when your phone is low.";

export const MINI_FALLBACK_VARIANTS = [
  { variantID: 0, color: "Black", capacity: "1500 Lightning", priceUSD: 12.99, priceGBP: 9.99, stock: 7 },
  { variantID: 0, color: "Black", capacity: "1500 USB-C", priceUSD: 12.99, priceGBP: 9.99, stock: 7 },
  { variantID: 0, color: "Pink", capacity: "1500 Lightning", priceUSD: 12.99, priceGBP: 9.99, stock: 7 },
  { variantID: 0, color: "Pink", capacity: "1500 USB-C", priceUSD: 12.99, priceGBP: 9.99, stock: 7 },
];

export const MINI_BLACK = "/images/mini/p1.webp";
export const MINI_PINK = "/images/mini/p2.webp";
export const MINI_BOTH = "/images/mini/p3.webp";
export const MINI_KEYS = "/images/mini/p4.webp";
export const MINI_USE = "/images/mini/use.webp";

export const MINI_IMAGES = [MINI_BLACK, MINI_PINK, MINI_BOTH, MINI_KEYS, MINI_USE];

export function miniGallery(color) {
  return color === "Pink"
    ? [MINI_PINK, MINI_USE, MINI_BOTH, MINI_BLACK, MINI_KEYS]
    : [MINI_BLACK, MINI_KEYS, MINI_BOTH, MINI_PINK, MINI_USE];
}

export const COLOR_SWATCH = {
  Black: "#1c1c1f",
  White: "#f4f4f4",
  Pink: "#e59bb3",
};

export function isMiniProduct(product) {
  return product?.name === MINI_PRODUCT_NAME;
}

export function fallbackMiniProduct() {
  return {
    productID: 0,
    name: MINI_PRODUCT_NAME,
    description: MINI_PRODUCT_DESCRIPTION,
    variants: MINI_FALLBACK_VARIANTS,
  };
}

export const CONNECTOR_LABEL = {
  "1500 Lightning": "Lightning",
  "1500 USB-C": "Type-C",
};

export function connectorLabel(capacity) {
  return CONNECTOR_LABEL[capacity] || capacity;
}

export function productImage(name) {
  return name === MINI_PRODUCT_NAME ? MINI_IMAGES[0] : HERO_IMAGE;
}

export function productThumb(name, color) {
  if (name === MINI_PRODUCT_NAME) {
    return color === "Pink" ? "/images/mini/p2.webp" : "/images/mini/p1.webp";
  }

  return color === "White" ? "/media/w2000.jpg" : "/images/a.webp";
}

export const HERO_IMAGE = "/images/a.webp";
export const LIFESTYLE_IMAGE = "/images/l.jpg";
export const GALLERY_IMAGES = ["/images/b.jpg", "/images/d.jpg", "/images/c.jpg"];

export const SHOTS = [
  "/images/a.webp",
  "/images/b.jpg",
  "/images/d.jpg",
  "/images/c.jpg",
  "/media/b2000-real.jpg",
  "/media/w2000.jpg",
  "/media/white-4000.jpg",
];

export const SIZE_VIDEO = "/media/size-compare.mp4";

export const ARABIC_SAR_2000 = 79;
export const ARABIC_SAR_4000 = 99;
export const ARABIC_SAR_MINI = 99;
export const ARABIC_PRODUCT_SAR = ARABIC_SAR_2000;
export const ARABIC_SHIPPING_SAR = 0;
export const ARABIC_COD_SHIPPING_SAR = 0;
// Cash on delivery is on. A cash order ships only after the customer confirms it on WhatsApp
// (the message must come from the phone on the order) and the admin presses "confirm".
export const ARABIC_COD_ENABLED = true;
export const STORE_WHATSAPP = "966566786181";
// The factory's own numbers from its product page (Dec 2026). Shown as the factory's, not ours.
export const FACTORY_RATING = 5.0;
export const FACTORY_REVIEWS = 65;
export const FACTORY_SOLD = 35225;
// Tuwaiq's fee, passed to the customer on online payment. Same value in OrderService.TuwaiqFeeSar.
export const ARABIC_TUWAIQ_FEE_SAR = 1.45;
// Two 4000mAh pieces: the second one costs 50 (99 + 50 = 149). Same value in OrderService.BundleOffSar.
export const ARABIC_BUNDLE_OFF = 49;

export function formatMoney(amount, currency) {
  if (isArabic || currency === "SAR") {
    // Whole riyals stay whole (79); amounts with halalas keep them (1.45, 80.45).
    const value = Math.round(Number(amount || 0) * 100) / 100;
    return `${Number.isInteger(value) ? value : value.toFixed(2)} ر.س`;
  }

  const symbol = currency === "GBP" ? "£" : "$";
  return `${symbol}${Number(amount).toFixed(2)}`;
}

export function arabicUnitPrice(capacity) {
  const cap = String(capacity || "");

  if (cap.includes("2000")) {
    return ARABIC_SAR_2000;
  }

  if (cap.includes("4000")) {
    return ARABIC_SAR_4000;
  }

  return ARABIC_SAR_MINI;
}

export function unitPrice(variant, currency) {
  if (isArabic || currency === "SAR") {
    return arabicUnitPrice(variant?.capacity);
  }

  if (!variant) {
    return 0;
  }

  return currency === "GBP" ? variant.priceGBP : variant.priceUSD;
}

// quantity = how many 4000mAh pieces are in the bag. The offer is for 4000mAh only.
export function bundleDiscount(quantity, currency) {
  if (!(isArabic || currency === "SAR")) {
    return 0;
  }

  return Number(quantity) >= 2 ? ARABIC_BUNDLE_OFF : 0;
}

export function shippingCost(quantity, currency) {
  if (isArabic || currency === "SAR") {
    return 0;
  }

  if (quantity >= 2) {
    return 0;
  }

  return currency === "GBP" ? 5.5 : 7;
}

export function checkoutShippingCost(quantity, currency, payMethod = "card") {
  if (isArabic || currency === "SAR") {
    return payMethod === "cod" ? ARABIC_COD_SHIPPING_SAR : 0;
  }

  return shippingCost(quantity, currency);
}

function isMiniCapacity(capacity) {
  return String(capacity || "").includes("1500");
}

function miniOrderQty(order) {
  return (order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function isMiniOrder(order) {
  const items = order.items || [];
  return items.length > 0 && items.every((item) => isMiniCapacity(item.capacity));
}

export function formatOrderLine(item, currency) {
  if (currency === "SAR") {
    return formatMoney(item.lineTotal, "SAR");
  }

  if (isArabic && isMiniCapacity(item.capacity)) {
    return `${arabicUnitPrice(item.capacity) * Number(item.quantity || 0)} ر.س`;
  }

  return formatMoney(item.lineTotal, currency);
}

// For TuwaiqPay orders the server keeps Tuwaiq's fee in shippingAmount (delivery itself is free).
export function shippingLabel(order) {
  return order?.paymentMethod === "TuwaiqPay" ? "رسوم خدمة الدفع" : null;
}

export function formatOrderShipping(order) {
  if (order.currency === "SAR") {
    return Number(order.shippingAmount) ? formatMoney(order.shippingAmount, "SAR") : "";
  }

  if (isArabic && isMiniOrder(order)) {
    return ARABIC_SHIPPING_SAR ? `${ARABIC_SHIPPING_SAR} ر.س` : "";
  }

  return Number(order.shippingAmount) ? formatMoney(order.shippingAmount, order.currency) : "";
}

export function formatOrderTotal(order) {
  if (order.currency === "SAR") {
    return formatMoney(order.total, "SAR");
  }

  if (isArabic && isMiniOrder(order)) {
    const qty = miniOrderQty(order);
    const shipping = qty >= 2 ? 0 : ARABIC_SHIPPING_SAR;
    return `${ARABIC_PRODUCT_SAR * qty + shipping} ر.س`;
  }

  return formatMoney(order.total, order.currency);
}

// The server accepts at most 10 of one item (OrderDtos [Range(1, 10)]).
export const ORDER_CAP = 10;

export function findVariant(variants, color, capacity) {
  return variants.find((variant) => variant.color === color && variant.capacity === capacity) || null;
}

// Pieces the customer can still order of this color + capacity: the real stock
// from the server, capped at ORDER_CAP per order. 0 means sold out.
export function stockOf(variants, color, capacity) {
  const variant = findVariant(variants || [], color, capacity);
  const stock = Number(variant?.stock ?? 0);
  return Math.max(0, Math.min(stock, ORDER_CAP));
}

export function inStock(variants, color, capacity) {
  return stockOf(variants, color, capacity) > 0;
}

export function limitedCopy() {
  return t("Limited stock");
}

export function stockReason(stock, color, capacity) {
  if (isArabic) {
    return stock === 1
      ? {
          title: "تبقى قطعة واحدة فقط",
          body: `هذه آخر قطعة متوفرة من اللون ${t(color)} بمنفذ ${t(connectorLabel(capacity))}. لا يمكن إضافة قطعة أخرى من هذا الخيار.`,
        }
      : {
          title: `المتبقي ${stock} قطع فقط`,
          body: `المتوفر حاليًا ${stock} قطع من اللون ${t(color)} بمنفذ ${t(connectorLabel(capacity))}. لا يمكن تجاوز هذه الكمية.`,
        };
  }

  if (stock === 1) {
    return {
      title: "Only 1 left in stock",
      body: `This is the only ${color} ${connectorLabel(capacity)} we have, so a second piece can't be added.`,
    };
  }

  return {
    title: `Only ${stock} left in stock`,
    body: `We only have ${stock} of this ${color} ${connectorLabel(capacity)}, so you can't add more than that.`,
  };
}

export function stockSummary() {
  return t("Limited stock");
}
