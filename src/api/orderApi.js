import { api } from "./client";

export function startPayPal(order) {
  return api.post("/api/orders/paypal", order);
}

export function capturePayPal(order) {
  return api.post("/api/orders/paypal/capture", order);
}

export function createCodOrder(order) {
  return api.post("/api/orders/cod", order);
}

export function startTuwaiqPay(order) {
  return api.post("/api/orders/tuwaiqpay/start", order);
}

export function confirmTuwaiqPay(body) {
  return api.post("/api/orders/tuwaiqpay/confirm", body);
}

// Opens an order from its private link (/o/NX-...?k=...). No account or phone needed.
export function getOrderByLink(orderNumber, key) {
  return api.get(`/api/orders/link/${encodeURIComponent(orderNumber)}`, { params: { k: key } });
}

export function orderLink(order) {
  return order?.accessKey ? `${window.location.origin}/o/${order.orderNumber}?k=${order.accessKey}` : "";
}

export function trackOrder(orderNumber, phone) {
  return api.post("/api/orders/track", { orderNumber, phone });
}

const SAVED_ORDERS_KEY = "tinyvolt_my_orders";

export function rememberLastOrder(orderNumber, phone) {
  const next = { orderNumber, phone };

  if (!next.orderNumber || !next.phone) {
    return;
  }

  try {
    const rows = readSavedOrders().filter((row) => row.orderNumber !== next.orderNumber);
    rows.unshift(next);
    localStorage.setItem(SAVED_ORDERS_KEY, JSON.stringify(rows.slice(0, 20)));
  } catch {
    // Ignore private-mode storage failures.
  }
}

export function readSavedOrders() {
  try {
    const rows = JSON.parse(localStorage.getItem(SAVED_ORDERS_KEY) || "[]");

    if (!Array.isArray(rows)) {
      return readLegacyOrder();
    }

    const saved = rows.filter((row) => row?.orderNumber && row?.phone);
    return saved.length ? saved : readLegacyOrder();
  } catch {
    return readLegacyOrder();
  }
}

export function readLastOrder() {
  return readSavedOrders()[0] || null;
}

function readLegacyOrder() {
  try {
    const row = JSON.parse(localStorage.getItem("tinyvolt_last_order") || "");
    return row?.orderNumber && row?.phone ? [row] : [];
  } catch {
    return [];
  }
}

export function getMyOrders() {
  return api.get("/api/orders");
}

export function getOrder(orderNumber) {
  return api.get(`/api/orders/${encodeURIComponent(orderNumber)}`);
}

export function requestReturn(orderNumber, body) {
  return api.post(`/api/orders/${encodeURIComponent(orderNumber)}/returns`, body);
}

// body: { phone?, key? }. A signed-in owner needs neither.
export function cancelOrder(orderNumber, body) {
  return api.post(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, body);
}

export function getAdminReturns() {
  return api.get("/api/admin/returns");
}

export function rejectReturn(returnNumber) {
  return api.post(`/api/admin/returns/${encodeURIComponent(returnNumber)}/reject`);
}

export function refundReturn(returnNumber) {
  return api.post(`/api/admin/returns/${encodeURIComponent(returnNumber)}/refund`);
}

export function recordVisit() {
  try {
    if (sessionStorage.getItem("tinyvolt_visit")) {
      return Promise.resolve();
    }
  } catch {
    // Safari private mode blocks storage.
  }

  const url = `${api.defaults.baseURL || ""}/api/activity/visits`;

  function post() {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url);
    }

    const image = new Image();
    image.src = `${api.defaults.baseURL || ""}/api/activity/pixel?t=${Date.now()}`;

    return fetch(url, {
      method: "POST",
      keepalive: true,
      mode: "cors",
    });
  }

  return post()
    .then((response) => {
      if (!response.ok) {
        throw new Error("visit");
      }

        try {
          sessionStorage.setItem("tinyvolt_visit", "1");
        } catch {
          // Safari private mode blocks storage.
        }
    })
    .catch(
      () =>
        new Promise((resolve) => {
          window.setTimeout(() => {
            post()
              .then((response) => {
                if (response.ok) {
                  try {
                    sessionStorage.setItem("tinyvolt_visit", "1");
                  } catch {
                    // Safari private mode blocks storage.
                  }
                }
              })
              .catch(() => {})
              .finally(resolve);
          }, 3000);
        })
    );
}

export function recordCart(body) {
  const pixel = new Image();
  pixel.src = `${api.defaults.baseURL || ""}/api/activity/cart-pixel?variantId=${encodeURIComponent(body.variantID)}&quantity=${encodeURIComponent(body.quantity)}&t=${Date.now()}`;

  return api.post("/api/activity/cart", body);
}

export function getAdminActivity() {
  return api.get("/api/admin/activity");
}

export function getAdminOrders() {
  return api.get("/api/admin/orders");
}

// body: { status?, trackingNumber?, refundDone? }. Leave a field out to keep it as it is.
// The webhook URL and key to paste in Mapit's settings (admin only).
export function getMapitWebhook() {
  return api.get("/api/admin/orders/mapit-webhook");
}

// Free rehearsal on Mapit: no shipment, no charge, the order is not changed.
export function testShipAdminOrder(orderNumber) {
  return api.post(`/api/admin/orders/${encodeURIComponent(orderNumber)}/ship-test`);
}

// Cash order: the customer's WhatsApp message came from the order's phone. Unlocks shipping.
export function confirmAdminOrderPhone(orderNumber) {
  return api.post(`/api/admin/orders/${encodeURIComponent(orderNumber)}/confirm-phone`);
}

// Sends the order to Mapit and books the carrier (J&T by default).
export function shipAdminOrder(orderNumber) {
  return api.post(`/api/admin/orders/${encodeURIComponent(orderNumber)}/ship`);
}

export function updateAdminOrder(orderNumber, body) {
  return api.patch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, body);
}
