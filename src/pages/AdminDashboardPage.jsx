import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { confirmAdminOrderPhone, getAdminActivity, getMapitWebhook, getAdminOrders, getAdminReturns, refundReturn, rejectReturn, shipAdminOrder, testShipAdminOrder, updateAdminOrder } from "../api/orderApi";
import { Spinner } from "../components/Spinner";
import { useStore } from "../context/StoreContext";
import { connectorLabel, formatMoney } from "../data/catalog";
import { isArabic, t } from "../i18n";

export function AdminDashboardPage() {
  const { session, setAuthOpen, storefront, switchStorefront } = useStore();
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [visits, setVisits] = useState([]);
  const [cartEvents, setCartEvents] = useState([]);
  const [filter, setFilter] = useState("saudi");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState("");
  const [switching, setSwitching] = useState(false);
  const [loading, setLoading] = useState(session?.role === "Admin");

  useEffect(() => {
    if (session?.role !== "Admin") {
      return undefined;
    }

    let active = true;
    setLoading(true);

    Promise.all([getAdminOrders(), getAdminReturns(), getAdminActivity()])
      .then(([orderRes, returnRes, activityRes]) => {
        if (!active) {
          return;
        }

        setOrders(orderRes.data || []);
        setReturns(returnRes.data || []);
        setVisits(activityRes.data?.visits || []);
        setCartEvents(activityRes.data?.cartEvents || []);
      })
      .catch((error) => {
        if (active) {
          setMessage(errorMessage(error, t("Could not load the admin board.")));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    // Live board: new visits, bag adds and orders every 20 seconds, without a reload.
    const timer = window.setInterval(() => {
      Promise.all([getAdminOrders(), getAdminActivity()])
        .then(([orderRes, activityRes]) => {
          if (!active) {
            return;
          }

          setOrders(orderRes.data || []);
          setVisits(activityRes.data?.visits || []);
          setCartEvents(activityRes.data?.cartEvents || []);
        })
        .catch(() => {});
    }, 20000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [session]);

  const visibleOrders = useMemo(() => orders.filter((order) => matchesFilter(order, filter)), [filter, orders]);
  const saudiCount = orders.filter((order) => order.country === "Saudi Arabia").length;
  const openReturns = returns.filter((row) => row.status === "Requested").length;

  async function onSwitch() {
    if (switching) {
      return;
    }

    setSwitching(true);

    try {
      await switchStorefront(storefront === "mini" ? "main" : "mini");
    } catch {
      setMessage(t("Could not switch the storefront."));
    } finally {
      setSwitching(false);
    }
  }

  async function decide(returnNumber, action, row) {
    if (action === "refund" && row?.manualRefund) {
      const amount = formatMoney(row.amount, row.currency);
      const sure = window.confirm(
        isArabic
          ? `تأكد إنك رجّعت ${amount} للعميل بنفسك (من تطبيق طويق أو تحويل). تسجّل الاسترجاع الحين؟`
          : `Have you sent ${amount} back to the customer yourself? Record the refund now?`
      );

      if (!sure) {
        return;
      }
    }

    setPending(returnNumber);
    setMessage("");

    try {
      if (action === "refund") {
        await refundReturn(returnNumber);
      } else {
        await rejectReturn(returnNumber);
      }

      const response = await getAdminReturns();
      setReturns(response.data || []);
    } catch (error) {
      setMessage(errorMessage(error, t("Could not update this return.")));
    } finally {
      setPending("");
    }
  }

  if (!session) {
    return (
      <section className="admin-board">
        <h2>{t("Admin board")}</h2>
        <p className="muted">{t("Sign in with an admin account.")}</p>
        <button type="button" className="primary" onClick={() => setAuthOpen(true)}>
          {t("Sign in")}
        </button>
      </section>
    );
  }

  if (session.role !== "Admin") {
    return (
      <section className="admin-board">
        <h2>{t("Admin board")}</h2>
        <p className="muted">{t("This page is for the store admin.")}</p>
        <Link className="text-button" to="/">
          {t("← Back to store")}
        </Link>
      </section>
    );
  }

  return (
    <section className="admin-board">
      <div className="admin-head">
        <div>
          <Link className="text-button" to="/">
            {t("← Back to store")}
          </Link>
          <h2 className="page-heading">{t("Admin board")}</h2>
          <p className="muted">{t("Orders, returns, and visitors in one place.")}</p>
        </div>
        <button type="button" className="ghost compact" disabled={switching} onClick={onSwitch}>
          {storefront === "mini" ? t("Back to main product") : t("Switch to 1500mAh")}
        </button>
      </div>

      <div className="admin-stats">
        <Stat label={t("Orders")} value={orders.length} />
        <Stat label={t("Saudi orders")} value={saudiCount} />
        <Stat label={t("Return requests")} value={openReturns} />
        <Stat label={t("Visitors")} value={visits.length} />
      </div>

      {!loading ? <LivePanel visits={visits} cartEvents={cartEvents} orders={orders} /> : null}

      <MapitWebhookBox />

      {message ? <p className="form-error">{message}</p> : null}
      {loading ? <Spinner label={t("Loading the admin board…")} /> : null}

      <h3 className="admin-section">{t("All orders")}</h3>
      <div className="inline-row" style={{ margin: "0 0 14px", flexWrap: "wrap" }}>
        {[
          ["saudi", "Saudi orders"],
          ["main", "Main product"],
          ["mini", "1500mAh"],
          ["all", "All orders"],
        ].map(([id, label]) => (
          <button key={id} type="button" className={filter === id ? "primary compact" : "ghost compact"} onClick={() => setFilter(id)}>
            {t(label)}
          </button>
        ))}
      </div>
      {!loading && visibleOrders.length === 0 ? <p className="muted">{t("No orders in this list.")}</p> : null}
      <div className="admin-list">
        {visibleOrders.map((order) => (
          <article
            className="admin-card"
            key={order.orderNumber}
            style={order.status === "Cancelled" ? { opacity: 0.6, borderColor: "#d33", background: "rgba(221, 51, 51, 0.05)" } : undefined}
          >
            <div className="admin-card-top">
              <b>{order.orderNumber}</b>
              <span>{t(productKind(order))}</span>
              <span style={order.status === "Cancelled" ? { color: "#d33", fontWeight: 700 } : undefined}>{t(order.status)}</span>
              <span>{payLabel(order.paymentMethod)}</span>
              <strong>{formatMoney(order.total, order.currency)}</strong>
            </div>
            <dl className="admin-kv">
              <Row label={t("Full name")} value={order.fullName} />
              <Row label={t("Phone number")} value={order.phone} />
              <Row label={t("Email")} value={order.email} />
              <Row label={t("Region")} value={order.region} />
              <Row label={t("City")} value={order.city} />
              <Row label={t("Address")} value={order.addressLine} />
              <Row label={t("Postal code")} value={order.postalCode && order.postalCode !== "00000" ? order.postalCode : "—"} />
              <Row label={t("Country")} value={t(order.country) || order.country} />
              <Row
                label={t("Items")}
                value={(order.items || [])
                  .map(
                    (item) =>
                      `${t(item.productName || productFromCapacity(item.capacity))} · ${t(item.color)} · ${t(connectorLabel(item.capacity))} × ${item.quantity}`
                  )
                  .join(" · ")}
              />
              <Row
                label={order.paymentMethod === "TuwaiqPay" ? "رسوم خدمة الدفع" : t("Shipping")}
                value={Number(order.shippingAmount) ? formatMoney(order.shippingAmount, order.currency) : t("Free")}
              />
              <Row label={t("Date")} value={formatWhen(order.createdAt)} />
            </dl>
            <PhoneConfirmBox
              order={order}
              onSaved={(saved) => setOrders((current) => current.map((row) => (row.orderNumber === saved.orderNumber ? saved : row)))}
            />
            <ShipmentBox
              order={order}
              onSaved={(saved) => setOrders((current) => current.map((row) => (row.orderNumber === saved.orderNumber ? saved : row)))}
            />
            <OrderControls
              order={order}
              onSaved={(saved) => setOrders((current) => current.map((row) => (row.orderNumber === saved.orderNumber ? saved : row)))}
            />
          </article>
        ))}
      </div>

      <h3 className="admin-section">{t("Return requests")}</h3>
      {!loading && returns.length === 0 ? <p className="muted">{t("No return requests yet.")}</p> : null}
      <div className="admin-list">
        {returns.map((row) => (
          <article className="admin-card" key={row.returnNumber}>
            <div className="admin-card-top">
              <b>{row.returnNumber}</b>
              <span>{row.orderNumber}</span>
              <span>{t(row.status)}</span>
              <strong>{formatMoney(row.amount, row.currency)}</strong>
            </div>
            <dl className="admin-kv">
              <Row label={t("Email")} value={row.email} />
              <Row
                label={t("Items")}
                value={(row.items || []).map((item) => `${t(item.color)} · ${t(connectorLabel(item.capacity))} × ${item.quantity}`).join(" · ")}
              />
              <Row label={t("Reason")} value={row.reason} />
              <Row label={isArabic ? "طريقة الدفع" : "Payment"} value={payLabel(row.paymentMethod)} />
              <Row label={t("Date")} value={formatWhen(row.createdAt)} />
            </dl>
            {row.status === "Requested" ? (
              <div className="inline-row" style={{ marginTop: 10 }}>
                <button type="button" className="primary compact" disabled={pending === row.returnNumber} onClick={() => decide(row.returnNumber, "refund", row)}>
                  {row.manualRefund ? (isArabic ? "تم الاسترجاع يدوياً" : "Mark refunded") : t("Refund")}
                </button>
                <button type="button" className="ghost compact" disabled={pending === row.returnNumber} onClick={() => decide(row.returnNumber, "reject")}>
                  {t("Reject")}
                </button>
              </div>
            ) : null}
          </article>
        ))}
      </div>

      <h3 className="admin-section">{t("Who opened the site")}</h3>
      {!loading && visits.length === 0 ? <p className="muted">{t("No visits yet.")}</p> : null}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("IP")}</th>
              <th>{t("Date")}</th>
            </tr>
          </thead>
          <tbody>
            {visits.map((visit) => (
              <tr key={visit.visitID}>
                <td>
                  {visit.ipAddress}
                  {isMine(visit) ? <span className="you-badge">{t("You")}</span> : null}
                </td>
                <td>{formatWhen(visit.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="admin-section">{t("Who added an item to the bag")}</h3>
      {!loading && cartEvents.length === 0 ? <p className="muted">{t("No bag activity yet.")}</p> : null}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{t("Item")}</th>
              <th>{t("Email")}</th>
              <th>{t("IP")}</th>
              <th>{t("Date")}</th>
            </tr>
          </thead>
          <tbody>
            {cartEvents.map((row) => (
              <tr key={row.cartEventID}>
                <td>
                  {t(row.color)} · {t(connectorLabel(row.capacity))} × {row.quantity}
                </td>
                <td>{row.email || t("Guest")}</td>
                <td>
                  {row.ipAddress || "—"}
                  {row.isMine ? <span className="you-badge">{t("You")}</span> : null}
                </td>
                <td>{formatWhen(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const STATUS_OPTIONS = [
  ["Placed", "تم الطلب"],
  ["Preparing", "قيد التجهيز"],
  ["Shipped", "تم الشحن"],
  ["Delivered", "تم التسليم"],
  ["Cancelled", "إلغاء الطلب"],
];

// Status + tracking number editor shown under each order card.
// Today's visitors, bag adds and orders (Riyadh day), and an alert with a beep when a new
// one comes in. The owner's own devices are left out (the server marks them "mine").
function LivePanel({ visits, cartEvents, orders }) {
  const seen = useRef(null);
  const [alerts, setAlerts] = useState([]);

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
  const isToday = (value) => new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" }) === today;

  const realVisits = visits.filter((row) => !row.mine);
  const realCarts = cartEvents.filter((row) => !row.mine);
  // A purchase is an order that went through: paid online, or cash on delivery placed.
  const realOrders = orders.filter((row) => row.status !== "Pending");

  const counts = {
    visits: realVisits.filter((row) => isToday(row.createdAt)).length,
    carts: realCarts.filter((row) => isToday(row.createdAt)).length,
    orders: realOrders.filter((row) => isToday(row.createdAt)).length,
  };

  useEffect(() => {
    const ids = {
      visits: new Set(realVisits.map((row) => row.visitID)),
      carts: new Set(realCarts.map((row) => row.cartEventID)),
      orders: new Set(realOrders.map((row) => row.orderNumber)),
    };

    // The first load only remembers what is already there.
    if (!seen.current) {
      seen.current = ids;
      return;
    }

    const fresh = [];
    realVisits.filter((row) => !seen.current.visits.has(row.visitID)).forEach(() => fresh.push("👀 زائر جديد دخل الموقع"));
    realCarts
      .filter((row) => !seen.current.carts.has(row.cartEventID))
      .forEach((row) => fresh.push(`🛒 أحد أضاف للسلة: ${row.capacity || ""} ${row.color === "White" ? "أبيض" : "أسود"} × ${row.quantity}`));
    realOrders
      .filter((row) => !seen.current.orders.has(row.orderNumber))
      .forEach((row) => fresh.push(`💰 طلب جديد ${row.orderNumber} · ${row.total} ر.س · ${row.paymentMethod === "COD" ? "دفع عند الاستلام" : "دفع إلكتروني"}`));

    seen.current = ids;

    if (fresh.length === 0) {
      return;
    }

    const stamp = new Date().toLocaleTimeString("ar-SA", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" });
    setAlerts((current) => [...fresh.map((text) => ({ text, stamp, key: `${stamp}-${Math.random()}` })), ...current].slice(0, 12));
    beep(fresh.some((text) => text.startsWith("💰")) ? 3 : 1);
    document.title = `(${fresh.length}) 🔔 لوحة التحكم`;
  }, [visits, cartEvents, orders]);

  useEffect(() => {
    const reset = () => {
      document.title = "NexuvoSaudi";
    };

    window.addEventListener("focus", reset);
    return () => window.removeEventListener("focus", reset);
  }, []);

  const box = { flex: 1, padding: 12, borderRadius: 12, background: "var(--card)", border: "1px solid var(--line)", textAlign: "center" };

  return (
    <div style={{ margin: "0 0 16px" }}>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={box}>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{counts.visits}</div>
          <div className="small">👀 زوار اليوم</div>
        </div>
        <div style={box}>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{counts.carts}</div>
          <div className="small">🛒 إضافة للسلة</div>
        </div>
        <div style={box}>
          <div style={{ fontSize: 26, fontWeight: 800, color: "var(--accent)" }}>{counts.orders}</div>
          <div className="small">💰 طلبات اليوم</div>
        </div>
      </div>
      <p className="small muted" style={{ margin: "6px 0 0" }}>
        يتحدث لحاله كل 20 ثانية · زياراتك أنت ما تنحسب · خل الصفحة مفتوحة عشان يجيك صوت التنبيه
      </p>
      {alerts.length ? (
        <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
          {alerts.map((alert) => (
            <div
              key={alert.key}
              className="small"
              style={{ padding: "8px 10px", borderRadius: 10, background: alert.text.startsWith("💰") ? "#dcfce7" : "var(--card)", border: "1px solid var(--line)" }}
            >
              {alert.text} <span className="muted">· {alert.stamp}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// A short beep (three for an order). Browsers play it only after you clicked the page once.
function beep(times) {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    const audio = new Context();

    for (let index = 0; index < times; index += 1) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = 880;
      gain.gain.value = 0.15;
      tone.connect(gain);
      gain.connect(audio.destination);
      const start = audio.currentTime + index * 0.25;
      tone.start(start);
      tone.stop(start + 0.15);
    }
  } catch {
    // No sound here: the alert still shows.
  }
}

// What to paste in Mapit (الحساب ← الإعدادات ← Webhook) so shipment updates reach the store.
// Hidden behind a button: the key is a secret.
function MapitWebhookBox() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  async function show() {
    setError("");

    try {
      const response = await getMapitWebhook();
      setData(response.data);
    } catch (requestError) {
      setError(errorMessage(requestError, "ما قدرنا نجيب بيانات الربط."));
    }
  }

  async function copy(label, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  }

  return (
    <div style={{ margin: "0 0 16px", padding: 12, borderRadius: 12, border: "1px solid var(--line, #ddd)" }}>
      <b>🔔 ربط إشعارات مابت</b>
      <p className="small muted" style={{ margin: "4px 0 8px" }}>
        في مابت: الحساب ← الإعدادات ← مربع Webhook. الصق الرابط في خانة URL، والمفتاح في خانة "رمز مرور API"، واضغط تأكيد.
      </p>
      {!data ? (
        <button type="button" className="ghost compact" onClick={show}>
          اعرض الرابط والمفتاح
        </button>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {[
            ["الرابط (URL)", data.url],
            ["المفتاح (رمز مرور API)", data.key],
          ].map(([label, value]) => (
            <div key={label} className="inline-row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span className="small" style={{ minWidth: 150 }}>{label}</span>
              <code dir="ltr" style={{ fontSize: 12, wordBreak: "break-all" }}>{value}</code>
              <button type="button" className="ghost compact" onClick={() => copy(label, value)}>
                {copied === label ? "انسخ ✓" : "نسخ"}
              </button>
            </div>
          ))}
        </div>
      )}
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}

// Shipment through Mapit: status, the "create shipment" button, the waybill and errors.
const SHIPMENT_LABELS = {
  CREATED: "انطلبت الشحنة، بانتظار رد شركة الشحن",
  AWAITING_PICKUP: "بانتظار المندوب يستلمها",
  CURRENTLY_SHIPPING: "في الطريق للعميل",
  DELIVERED: "وصلت للعميل",
  RETURNED: "رجعت لك",
  CANCELED: "انلغت الشحنة",
  FAILED: "فشلت الشحنة",
  ERROR: "ما انعملت الشحنة",
};

// Cash orders: shows whether the customer confirmed on WhatsApp. Before pressing confirm,
// check in WhatsApp that the message with this order number came from the phone shown here.
function PhoneConfirmBox({ order, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (order.paymentMethod !== "COD" || order.status === "Cancelled") {
    return null;
  }

  if (order.phoneConfirmedAt) {
    return (
      <p className="small" style={{ color: "#15803d", fontWeight: 700, margin: "8px 0" }}>
        ✅ الرقم مؤكد بالواتساب · {formatWhen(order.phoneConfirmedAt)}
      </p>
    );
  }

  const raw = String(order.phone || "").replace(/\D/g, "").replace(/^00/, "");
  const digits = raw.startsWith("966") ? raw : raw.startsWith("0") ? `966${raw.slice(1)}` : raw.length === 9 ? `966${raw}` : raw;

  async function confirm() {
    const ok = window.confirm(
      `تأكدت إن رسالة "أأكد طلبي رقم ${order.orderNumber}" جاتك في الواتساب من الرقم ${order.phone}؟`
    );

    if (!ok) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      const response = await confirmAdminOrderPhone(order.orderNumber);
      onSaved(response.data);
    } catch (err) {
      setError(err?.response?.data?.message || "ما قدرنا نأكد الطلب. جرب مرة ثانية.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ border: "2px solid #f59e0b", background: "#fffbeb", borderRadius: 12, padding: 12, margin: "10px 0" }}>
      <b>⏳ بانتظار تأكيد العميل بالواتساب</b>
      <p className="small" style={{ margin: "6px 0" }}>
        اشحن بعد ما توصلك رسالة فيها رقم الطلب {order.orderNumber} من نفس الرقم {order.phone}.
      </p>
      <div className="inline-row">
        <button type="button" className="primary compact" disabled={busy} onClick={confirm}>
          {busy ? "..." : "تأكيد الرقم"}
        </button>
        {digits ? (
          <a className="ghost compact" href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer">
            فتح محادثته
          </a>
        ) : null}
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  );
}

function ShipmentBox({ order, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [test, setTest] = useState(null);
  const [testing, setTesting] = useState(false);
  const state = order.shipmentStatus;
  const canShip =
    (order.status === "Placed" || order.status === "Preparing") &&
    (!state || state === "ERROR" || state === "FAILED" || state === "CANCELED");

  if (order.status === "Pending") {
    return null;
  }

  async function runTest() {
    if (testing) {
      return;
    }

    setTesting(true);
    setTest(null);

    try {
      const response = await testShipAdminOrder(order.orderNumber);
      setTest(response.data);
    } catch (error) {
      setTest({ ok: false, steps: [{ ok: false, text: errorMessage(error, "ما قدرنا نسوي التجربة.") }] });
    } finally {
      setTesting(false);
    }
  }

  async function ship() {
    if (busy) {
      return;
    }

    setBusy(true);
    setNote("");

    try {
      const response = await shipAdminOrder(order.orderNumber);
      onSaved(response.data);
    } catch (error) {
      const saved = error?.response?.data?.order;

      if (saved) {
        onSaved(saved);
      }

      setNote(errorMessage(error, "ما انعملت الشحنة."));
    } finally {
      setBusy(false);
    }
  }

  const bad = state === "ERROR" || state === "FAILED" || state === "RETURNED";

  return (
    <div style={{ marginTop: 12, padding: 10, borderRadius: 10, border: `1px solid ${bad ? "#d33" : "var(--line, #ddd)"}` }}>
      <div className="small" style={{ fontWeight: 700, marginBottom: 6 }}>
        🚚 الشحن{order.shipmentCompany ? ` · ${order.shipmentCompany}` : ""}
      </div>
      {state ? (
        <p className="small" style={{ margin: "0 0 6px", color: bad ? "#d33" : undefined }}>
          {SHIPMENT_LABELS[state] || state}
        </p>
      ) : null}
      {order.shipmentError ? (
        <p className="small" style={{ margin: "0 0 6px", color: "#d33" }}>
          {order.shipmentError}
        </p>
      ) : null}
      <div className="inline-row" style={{ gap: 8, flexWrap: "wrap" }}>
        {canShip ? (
          <button type="button" className="primary compact" onClick={ship} disabled={busy}>
            {busy ? "جاري إنشاء الشحنة…" : state ? "حاول مرة ثانية" : "إنشاء شحنة"}
          </button>
        ) : null}
        {order.awbUrl ? (
          <a className="ghost compact" href={order.awbUrl} target="_blank" rel="noreferrer">
            🖨️ اطبع البوليصة
          </a>
        ) : null}
        {order.trackingUrl ? (
          <a className="ghost compact" href={order.trackingUrl} target="_blank" rel="noreferrer">
            تتبّع الشحنة
          </a>
        ) : null}
        <button type="button" className="ghost compact" onClick={runTest} disabled={testing}>
          {testing ? "جاري التجربة…" : "🧪 تجربة الشحن (ببلاش)"}
        </button>
      </div>
      {test ? (
        <div className="small" style={{ marginTop: 8, padding: 8, borderRadius: 8, background: "rgba(0,0,0,0.04)" }}>
          <b>{test.ok ? "✅ التجربة نجحت، الطلب جاهز للشحن" : "❌ فيه مشكلة"}</b>
          {(test.steps || []).map((step, index) => (
            <div key={index} style={{ color: step.ok ? undefined : "#d33" }}>
              {step.ok ? "✔" : "✖"} {step.text}
            </div>
          ))}
          {test.options?.length ? (
            <details style={{ marginTop: 4 }}>
              <summary>كل الشركات ({test.options.length})</summary>
              {test.options.map((name) => (
                <div key={name}>{name}</div>
              ))}
            </details>
          ) : null}
          {test.chosen ? (
            <details style={{ marginTop: 4 }}>
              <summary>تفاصيل الشركة المختارة (السعر وغيره)</summary>
              <pre dir="ltr" style={{ whiteSpace: "pre-wrap", fontSize: 11, margin: 0 }}>{JSON.stringify(test.chosen, null, 2)}</pre>
            </details>
          ) : null}
        </div>
      ) : null}
      {note && note !== order.shipmentError ? <p className="small" style={{ margin: "6px 0 0", color: "#d33" }}>{note}</p> : null}
    </div>
  );
}

function OrderControls({ order, onSaved }) {
  const [status, setStatus] = useState(order.status);
  const [tracking, setTracking] = useState(order.trackingNumber || "");
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");

  // An unpaid card order: the server refuses changes, so show why instead of controls.
  if (order.status === "Pending") {
    return <p className="muted">{isArabic ? "الطلب بانتظار تأكيد الدفع من طويق." : "Waiting for Tuwaiq payment."}</p>;
  }

  // A cancelled order can't be moved again; only the refund is left to record.
  if (order.status === "Cancelled") {
    return <CancelledControls order={order} onSaved={onSaved} />;
  }

  const changed = status !== order.status || tracking.trim() !== (order.trackingNumber || "");

  async function save() {
    if (status === "Cancelled") {
      const sure = window.confirm(
        isArabic ? `إلغاء الطلب ${order.orderNumber}؟ ما يمكن التراجع عنه.` : `Cancel order ${order.orderNumber}? This can't be undone.`
      );

      if (!sure) {
        return;
      }
    }

    setSaving(true);
    setNote("");

    try {
      const response = await updateAdminOrder(order.orderNumber, { status, trackingNumber: tracking.trim() });
      onSaved(response.data);
      setNote(isArabic ? "تم الحفظ." : "Saved.");
    } catch (error) {
      setNote(errorMessage(error, isArabic ? "ما انحفظ. حاول مرة ثانية." : "Not saved. Try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="inline-row" style={{ marginTop: 12, gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <select value={status} onChange={(event) => setStatus(event.target.value)} disabled={saving}>
        {STATUS_OPTIONS.map(([value, arabic]) => (
          <option key={value} value={value}>
            {isArabic ? arabic : value}
          </option>
        ))}
      </select>
      <input
        value={tracking}
        onChange={(event) => setTracking(event.target.value)}
        placeholder={isArabic ? "رقم التتبع" : "Tracking number"}
        maxLength={50}
        disabled={saving}
      />
      <button type="button" className="primary compact" onClick={save} disabled={saving || !changed}>
        {saving ? (isArabic ? "جاري الحفظ…" : "Saving…") : isArabic ? "حفظ" : "Save"}
      </button>
      {note ? <span className="muted">{note}</span> : null}
    </div>
  );
}

function CancelledControls({ order, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const amount = formatMoney(order.total, order.currency);

  async function markRefunded() {
    const sure = window.confirm(
      isArabic
        ? `تأكد إنك رجّعت ${amount} للعميل من تطبيق طويق. تسجّل الاسترجاع الحين؟`
        : `Have you sent ${amount} back from the Tuwaiq app? Record the refund now?`
    );

    if (!sure) {
      return;
    }

    setSaving(true);
    setNote("");

    try {
      const response = await updateAdminOrder(order.orderNumber, { refundDone: true });
      onSaved(response.data);
    } catch (error) {
      setNote(errorMessage(error, isArabic ? "ما انحفظ. حاول مرة ثانية." : "Not saved. Try again."));
    } finally {
      setSaving(false);
    }
  }

  if (order.needsRefund) {
    return (
      <div className="inline-row" style={{ marginTop: 12, gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ color: "#d33" }}>{isArabic ? `مطلوب إرجاع ${amount}` : `Refund due: ${amount}`}</b>
        <button type="button" className="primary compact" onClick={markRefunded} disabled={saving}>
          {saving ? (isArabic ? "جاري الحفظ…" : "Saving…") : isArabic ? "تم الاسترجاع" : "Refund sent"}
        </button>
        {note ? <span className="muted">{note}</span> : null}
      </div>
    );
  }

  return (
    <p className="muted" style={{ marginTop: 12 }}>
      {order.refundedAt
        ? isArabic
          ? `ملغي · تم إرجاع ${amount}`
          : `Cancelled · ${amount} refunded`
        : isArabic
          ? "ملغي · ما فيه مبلغ يرجع (دفع عند الاستلام)"
          : "Cancelled · nothing to refund (cash on delivery)"}
    </p>
  );
}

function Stat({ label, value }) {
  return (
    <div className="admin-stat">
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}

function matchesFilter(order, filter) {
  const mini = isMiniOrder(order);

  if (filter === "saudi") {
    return order.country === "Saudi Arabia";
  }

  if (filter === "main") {
    return order.country === "Saudi Arabia" && !mini;
  }

  if (filter === "mini") {
    return order.country === "Saudi Arabia" && mini;
  }

  return true;
}

function isMiniOrder(order) {
  return (order.items || []).some((item) => String(item.capacity || "").startsWith("1500"));
}

function productKind(order) {
  return isMiniOrder(order) ? "1500mAh" : "Main product";
}

function productFromCapacity(capacity) {
  return String(capacity || "").startsWith("1500") ? "Mini Power Bank" : "Keychain Power Bank";
}

function payLabel(method) {
  if (method === "TuwaiqPay") {
    return "طويق باي";
  }

  if (method === "COD") {
    return t("Cash on delivery");
  }

  if (method === "Link") {
    return t("Pay now");
  }

  return method || "—";
}

function formatWhen(value) {
  const text = String(value || "");
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
  return date.toLocaleString(isArabic ? "ar-SA" : "en-US");
}

function isMine(row) {
  return Boolean(row?.mine || row?.isMine);
}
