import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getOrder, orderLink, readSavedOrders, requestReturn, trackOrder } from "../api/orderApi";
import { errorMessage } from "../api/client";
import { Spinner } from "../components/Spinner";
import { useStore } from "../context/StoreContext";
import { connectorLabel, formatOrderLine, formatOrderShipping, formatOrderTotal } from "../data/catalog";
import { t, tx } from "../i18n";

const STEPS = ["Placed", "Preparing", "Shipped", "Delivered"];

export function OrderPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const { session, setAuthOpen } = useStore();
  const [order, setOrder] = useState(location.state?.order || null);
  const [missing, setMissing] = useState(false);
  const [justPlaced, setJustPlaced] = useState(Boolean(location.state?.justPlaced));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [orderNumber]);

  useEffect(() => {
    if (location.state?.order?.orderNumber === orderNumber) {
      setOrder(location.state.order);
      setMissing(false);
      setJustPlaced(Boolean(location.state.justPlaced));
    }
  }, [location.state, orderNumber]);

  useEffect(() => {
    let active = true;

    async function load() {
      if (session) {
        try {
          const response = await getOrder(orderNumber);
          if (active) {
            setOrder(response.data);
            setMissing(false);
          }
          return;
        } catch {
          // Guest orders on this phone are opened from local storage.
        }
      }

      const saved = readSavedOrders().find((row) => row.orderNumber === orderNumber);

      if (saved?.phone) {
        try {
          const response = await trackOrder(orderNumber, saved.phone);
          if (active) {
            setOrder(response.data);
            setMissing(false);
          }
          return;
        } catch {
          // Fall through to the empty state.
        }
      }

      if (active && !order) {
        setMissing(true);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [orderNumber, session]);

  async function copyOrderNumber() {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!order && !missing) {
    return <Spinner label={t("Loading your order…")} />;
  }

  if (!order) {
    return (
      <section className="receipt">
        <Link className="text-button" to="/orders">
          {t("← Back to store")}
        </Link>
        <h2>{t("Could not open this order")}</h2>
        <p className="muted">
          {tx(
            "Open it from Your orders, or find it with your order number and the phone you used at checkout.",
            "افتحه من طلباتي، أو استرجعه برقم الطلب والجوال اللي استخدمته عند الشراء."
          )}
        </p>
        <Link className="primary" to="/orders">
          {tx("Find my order", "استرجاع طلبي")}
        </Link>
      </section>
    );
  }

  const stepIndex = Math.max(0, STEPS.indexOf(order.status));
  const phone = order.phone || readSavedOrders().find((row) => row.orderNumber === order.orderNumber)?.phone || "";

  return (
    <section className="receipt">
      <Link className="text-button" to="/orders">
        {t("Your orders")}
      </Link>

      {justPlaced ? (
        <div className="guest-keep-box" role="status">
          <span className="pay-notice-badge">{tx("Order received", "تم استلام الطلب")}</span>
          <h3>{tx("Save your order link", "احفظ رابط طلبك")}</h3>
          <p>
            {tx(
              "This private link opens your order on any phone, no account needed. Send it to yourself on WhatsApp.",
              "هالرابط الخاص يفتح طلبك من أي جوال بدون حساب. أرسله لنفسك واتساب عشان يكون عندك."
            )}
          </p>
          <OrderLinkActions order={order} />
          <div className="guest-keep-row">
            <div>
              <span className="small">{tx("Order number", "رقم الطلب")}</span>
              <b dir="ltr">{order.orderNumber}</b>
            </div>
            <button type="button" className="ghost compact" onClick={copyOrderNumber}>
              {copied ? tx("Copied", "تم النسخ") : tx("Copy", "نسخ")}
            </button>
          </div>
          {phone ? (
            <p className="small">
              {tx("Phone used", "الجوال المستخدم")}: <b dir="ltr">{phone}</b>
            </p>
          ) : null}
          {!session ? (
            <button type="button" className="ghost full" onClick={() => setAuthOpen(true)}>
              {tx("Optional: sign in to save your orders", "اختياري: سجّل دخول لحفظ طلباتك")}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="eyebrow">
        {tx("ORDER", "طلب")} {order.orderNumber}
      </div>
      <h2 className="page-heading">{t("Track your order")}</h2>
      <p className="muted">
        {formatWhen(order.createdAt)} · {formatOrderTotal(order)}
        {order.paymentMethod ? ` · ${t(order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod)}` : ""}
      </p>
      <div className="track">
        {STEPS.map((label, index) => (
          <div className={index <= stepIndex ? "step done" : "step"} key={label}>
            <div className="rail">
              <div className="step-dot" />
              {index < STEPS.length - 1 ? <div className="step-line" /> : null}
            </div>
            <div>
              <b>{t(stepCopy(label, order)[0])}</b>
              <div className="small">{t(stepCopy(label, order)[1])}</div>
            </div>
          </div>
        ))}
      </div>
      <h3>{t("Items")}</h3>
      {order.items.map((item) => (
        <div className="bag-line" key={item.orderItemID}>
          <div className="grow">
            <b>
              {t(item.color)} · {t(connectorLabel(item.capacity))}
            </b>
            <div className="small">
              {tx("Qty", "الكمية")} {item.quantity}
            </div>
          </div>
          <b>{formatOrderLine(item, order.currency)}</b>
        </div>
      ))}
      <p className="small">
        {tx("Ships to", "يُشحن إلى")} {order.fullName}, {order.addressLine}, {order.city}
        {order.region ? ` ${t(order.region)}` : ""}
        {order.postalCode && order.postalCode !== "00000" ? ` ${order.postalCode}` : ""}, {t(order.country)}
      </p>
      <div className="total-row" style={{ fontWeight: 400, fontSize: 14 }}>
        <span className="small">{t("Shipping")}</span>
        <b>{formatOrderShipping(order) || t("Free")}</b>
      </div>
      <div className="total-row">
        <span>{t("Total")}</span>
        <span>{formatOrderTotal(order)}</span>
      </div>
      <ReturnBox order={order} onDone={setOrder} />
      {!justPlaced && order.accessKey ? (
        <div className="return-box">
          <h3>{tx("Order link", "رابط الطلب")}</h3>
          <p className="muted">{tx("Opens this order on any phone.", "يفتح هالطلب من أي جوال.")}</p>
          <OrderLinkActions order={order} />
        </div>
      ) : null}
    </section>
  );
}

function OrderLinkActions({ order }) {
  const [copied, setCopied] = useState(false);
  const link = orderLink(order);

  if (!link) {
    return null;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const text = tx(`My NexuvoSaudi order ${order.orderNumber}: ${link}`, `طلبي من NexuvoSaudi رقم ${order.orderNumber}: ${link}`);

  return (
    <div className="inline-row" style={{ gap: 8, flexWrap: "wrap", marginTop: 8 }}>
      <a className="primary compact" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
        {tx("Send to my WhatsApp", "أرسله لنفسي واتساب")}
      </a>
      <button type="button" className="ghost compact" onClick={copy}>
        {copied ? tx("Copied", "تم النسخ") : tx("Copy link", "نسخ الرابط")}
      </button>
    </div>
  );
}

function ReturnBox({ order, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const returns = order.returns || [];
  const tooOld = Date.now() - new Date(order.createdAt).getTime() > 3 * 24 * 60 * 60 * 1000;
  const open = returns.some((row) => row.status === "Requested");

  async function submit(event) {
    event.preventDefault();

    if (busy) {
      return;
    }

    const text = reason.trim();

    if (text.length < 5) {
      setError(t("Tell us why you are returning this, in a few words."));
      return;
    }

    const phone = readSavedOrders().find((row) => row.orderNumber === order.orderNumber)?.phone || order.phone || "";
    setBusy(true);
    setError("");

    try {
      const response = await requestReturn(order.orderNumber, {
        reason: text,
        phone,
        items: (order.items || []).map((item) => ({ orderItemID: item.orderItemID, quantity: item.quantity })),
      });
      onDone(response.data);
    } catch (requestError) {
      setError(t(errorMessage(requestError, "Could not start this return.")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="return-box">
      <h3>{t("Returns")}</h3>
      {returns.map((row) => (
        <p className="small" key={row.returnNumber}>
          {row.returnNumber} · {t(row.status)} · {row.reason}
        </p>
      ))}
      {tooOld ? <p className="muted">{t("The 3-day return window for this order has closed.")}</p> : null}
      {open ? <p className="muted">{tx("We have your return request.", "استلمنا طلب الإرجاع.")}</p> : null}
      {!tooOld && !open ? (
        <form onSubmit={submit}>
          <p className="muted">{tx("3 days from delivery. Manufacturing defects only. No return if it works.", "3 أيام من الاستلام. عيوب تصنيع فقط. ما فيه استرجاع إذا يشتغل.")}</p>
          <label className="field-label" htmlFor="return-reason">
            {tx("Describe the defect", "صف العيب")}
          </label>
          <input id="return-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("A short reason")} />
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" className="ghost full" disabled={busy}>
            {busy ? t("Sending your return…") : t("Request return")}
          </button>
        </form>
      ) : null}
    </div>
  );
}

function stepCopy(label, order) {
  if (label === "Placed") {
    return ["Order placed", "We have your order"];
  }

  if (label === "Preparing") {
    return ["Preparing", "Packing your power bank"];
  }

  if (label === "Shipped") {
    return [
      "Shipped",
      order.trackingNumber ? tx(`Tracking: ${order.trackingNumber}`, `رقم التتبع: ${order.trackingNumber}`) : "Tracking number shows here",
    ];
  }

  return ["Delivered", "Handed to you"];
}

function formatWhen(value) {
  const text = String(value || "");
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
  return date.toLocaleString();
}
