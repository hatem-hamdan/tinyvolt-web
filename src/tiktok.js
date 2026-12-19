import { api } from "./api/client";
import { captureClickParams, restoreClickParamsToUrl } from "./attribution";

const CLICK_KEY = "tinyvolt_ttclid";
const OWNER_KEY = "nx-owner-device";

// The owner's own devices send nothing to Snap or TikTok (browser or server), so tests
// don't count as customers. A device is marked when the admin board opens on it.
export function isOwnerDevice() {
  try {
    return localStorage.getItem(OWNER_KEY) === "1";
  } catch {
    return false;
  }
}

export function markOwnerDevice() {
  try {
    localStorage.setItem(OWNER_KEY, "1");
  } catch {
    // Storage blocked: the server still skips the owner's internet connections.
  }
}

export function contentId(color, capacity) {
  return `${color}|${capacity}`;
}

export function rememberTikTokClick() {
  restoreClickParamsToUrl();
  const click = captureClickParams().ttclid;

  if (click) {
    try {
      localStorage.setItem(CLICK_KEY, click.slice(0, 200));
    } catch {
      // Safari private mode blocks storage.
    }
  }
}

export function readSnapClick() {
  const stored = captureClickParams();
  return (stored.ScCid || stored.sccid || "").slice(0, 200);
}

export function readSnapCookie() {
  const match = document.cookie.match(/(?:^|; )_scid=([^;]*)/);
  return match ? decodeURIComponent(match[1]).slice(0, 200) : "";
}

export function readTtclid() {
  try {
    return localStorage.getItem(CLICK_KEY) || "";
  } catch {
    return "";
  }
}

export function readTtp() {
  const match = document.cookie.match(/(?:^|; )_ttp=([^;]*)/);
  return match ? decodeURIComponent(match[1]).slice(0, 200) : "";
}

const SNAP_EVENTS = {
  ViewContent: "VIEW_CONTENT",
  AddToCart: "ADD_CART",
  InitiateCheckout: "START_CHECKOUT",
  Purchase: "PURCHASE",
};

function trackSnap(name, { currency, value, contents, email, phone, eventId } = {}) {
  if (typeof window.snaptr !== "function") {
    return;
  }

  const snapName = SNAP_EVENTS[name];

  if (!snapName) {
    return;
  }

  const items = contents || [];
  const payload = {
    price: Number(value) || 0,
    currency: currency || "SAR",
    item_ids: items.map((item) => item.id).filter(Boolean),
    number_items: items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0) || 1,
    item_category: "Electronics",
  };

  if (eventId) {
    payload.transaction_id = String(eventId);
    payload.client_dedup_id = String(eventId);
  }

  if (email) {
    payload.user_email = email;
  }

  if (phone) {
    payload.user_phone_number = String(phone);
  }

  window.snaptr("track", snapName, payload);
}

export function identifyTikTok(email) {
  if (isOwnerDevice()) {
    return;
  }

  if (email && typeof window.snaptr === "function") {
    window.snaptr("init", "b32a14d7-fe32-498b-b699-37607bd99005", { user_email: email });
  }

  if (!email || typeof window.ttq?.identify !== "function") {
    return;
  }

  window.ttq.identify({
    email,
    external_id: email,
  });
}

export function trackPage() {
  rememberTikTokClick();
  if (isOwnerDevice()) {
    return;
  }
  window.ttq?.page();
  window.snaptr?.("track", "PAGE_VIEW");
}

export function trackTikTok(name, { eventId, currency, value, contents, phone } = {}, options = {}) {
  if (isOwnerDevice()) {
    return;
  }

  const id = eventId || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const properties = {
    contents: (contents || []).map((item) => ({
      content_id: item.id,
      content_name: item.name,
      content_type: "product",
      price: Number(item.price) || 0,
      quantity: item.quantity,
    })),
    content_type: "product",
    value: Number(value) || 0,
    currency,
  };

  window.ttq?.track(name, properties, { event_id: id });
  trackSnap(name, {
    currency,
    value,
    contents,
    email: undefined,
    phone,
    eventId: id,
  });

  if (options.pixelOnly || name === "Purchase") {
    return;
  }

  api.post("/api/tiktok/events", {
    event: name,
    eventId: id,
    url: window.location.href,
    currency,
    value: Number(value) || 0,
    phone: phone || undefined,
    ttclid: readTtclid() || undefined,
    ttp: readTtp() || undefined,
    scClickId: readSnapClick() || undefined,
    scCookie1: readSnapCookie() || undefined,
    contents: (contents || []).map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      price: Number(item.price) || 0,
    })),
  }).catch(() => {});
}
