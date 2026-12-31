import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { cancelOrder, getOrder, orderLink, readSavedOrders, requestReturn, trackOrder } from "../api/orderApi";
import { errorMessage } from "../api/client";
import { Spinner } from "../components/Spinner";
import { useStore } from "../context/StoreContext";
import { STORE_WHATSAPP, connectorLabel, formatOrderLine, formatOrderShipping, formatOrderTotal, shippingLabel } from "../data/catalog";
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

      {order.paymentMethod === "COD" && !order.phoneConfirmedAt && order.status !== "Cancelled" ? (
        <ConfirmOnWhatsApp order={order} />
      ) : null}

      {justPlaced && session ? (
        // Signed in: the order is already in the account, so no link to keep.
        <div className="guest-keep-box" role="status">
          <span className="pay-notice-badge">{tx("Order received", "تم استلام الطلب")}</span>
          <p>
            {tx(
              "Your order is saved in your account. Open it from My orders on any device.",
              "طلبك محفوظ في حسابك، وتلقاه في \"طلباتي\" من أي جهاز."
            )}
          </p>
        </div>
      ) : null}

      {justPlaced && !session ? (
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
      {order.status === "Cancelled" ? <CancelledNotice order={order} /> : null}
      <div className="track" style={order.status === "Cancelled" ? { display: "none" } : undefined}>
        {STEPS.map((label, index) => (
          <div className={index <= stepIndex ? "step done" : "step"} key={label}>
            <div className="rail">
              <div className="step-dot" />
              {index < STEPS.length - 1 ? <div className="step-line" /> : null}
            </div>
            <div>
              <b>{t(stepCopy(label, order)[0])}</b>
              <div className="small">{t(stepCopy(label, order)[1])}</div>
              {label === "Shipped" && order.trackingUrl ? (
                <a className="small" href={order.trackingUrl} target="_blank" rel="noreferrer">
                  {tx("Track your parcel ↗", "تتبّع شحنتك ↗")}
                </a>
              ) : null}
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
        <span className="small">{shippingLabel(order) || t("Shipping")}</span>
        <b>{formatOrderShipping(order) || t("Free")}</b>
      </div>
      <div className="total-row">
        <span>{t("Total")}</span>
        <span>{formatOrderTotal(order)}</span>
      </div>
      <OrderActions order={order} onDone={setOrder} />
      {!justPlaced && !session && order.accessKey ? (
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

// One action box that changes with the order status:
// before shipping -> cancel, on the way -> note, delivered -> report a defect.
function OrderActions({ order, onDone }) {
  if (order.status === "Placed" || order.status === "Preparing") {
    return <CancelBox order={order} onDone={onDone} />;
  }

  if (order.status === "Shipped") {
    return (
      <div className="return-box">
        <p className="muted">{tx("Your order is on the way, so it can't be cancelled now.", "طلبك في الطريق، ما يمكن إلغاؤه الحين.")}</p>
      </div>
    );
  }

  if (order.status === "Delivered") {
    return <ReturnBox order={order} onDone={onDone} />;
  }

  return null;
}

function CancelBox({ order, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const paidByCard = order.paymentMethod === "TuwaiqPay";

  async function cancel() {
    if (busy) {
      return;
    }

    const question = paidByCard
      ? tx("Cancel this order? We'll send your money back.", "متأكد تبي تلغي الطلب؟ بنرجّع لك المبلغ.")
      : tx("Cancel this order?", "متأكد تبي تلغي الطلب؟");

    if (!window.confirm(question)) {
      return;
    }

    const phone = readSavedOrders().find((row) => row.orderNumber === order.orderNumber)?.phone || order.phone || "";
    setBusy(true);
    setError("");

    try {
      const response = await cancelOrder(order.orderNumber, { phone, key: order.accessKey || undefined });
      onDone(response.data);
    } catch (requestError) {
      setError(t(errorMessage(requestError, "Could not cancel this order.")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="return-box">
      <h3>{tx("Changed your mind?", "غيّرت رأيك؟")}</h3>
      <p className="muted">{tx("You can cancel until the order ships.", "تقدر تلغي الطلب قبل ما ينشحن.")}</p>
      {error ? <p className="form-error">{error}</p> : null}
      <button type="button" className="ghost full" onClick={cancel} disabled={busy}>
        {busy ? tx("Cancelling…", "جاري الإلغاء…") : tx("Cancel order", "إلغاء الطلب")}
      </button>
    </div>
  );
}

function CancelledNotice({ order }) {
  const paidByCard = order.paymentMethod === "TuwaiqPay";

  return (
    <div className="return-box" role="status">
      <h3>{tx("Order cancelled", "تم إلغاء الطلب")}</h3>
      {paidByCard && order.refundedAt ? (
        <p className="muted">{tx("Your money has been sent back.", "تم إرجاع المبلغ لك.")}</p>
      ) : null}
      {paidByCard && !order.refundedAt ? (
        <p className="muted">{tx("We'll send your money back and let you know.", "بنرجّع لك المبلغ ونبلغك.")}</p>
      ) : null}
    </div>
  );
}

function ReturnBox({ order, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const returns = order.returns || [];
  // 7 days count from delivery (older orders have no delivery date, so the order date is used).
  const tooOld = Date.now() - new Date(order.deliveredAt || order.createdAt).getTime() > 7 * 24 * 60 * 60 * 1000;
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
      {tooOld ? <p className="muted">{t("The 7-day return window for this order has closed.")}</p> : null}
      {open ? <p className="muted">{tx("We have your return request.", "استلمنا طلب الإرجاع.")}</p> : null}
      {!tooOld && !open ? (
        <form onSubmit={submit}>
          <p className="muted">{tx("7 days from delivery. A defect: we replace it. Changed your mind: unused and in its packaging, return shipping on you.", "7 أيام من الاستلام. إذا فيه عيب نستبدله. وإذا غيّرت رأيك: بشرط ما يكون مستخدم وبتغليفه، وشحن الإرجاع عليك.")}</p>
          <label className="field-label" htmlFor="return-reason">
            {tx("Why are you returning it?", "سبب الإرجاع")}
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

// Cash orders: the customer sends one WhatsApp message from the phone on the order.
// The admin checks the sender's number matches and confirms; only then is the order shipped.
function ConfirmOnWhatsApp({ order }) {
  const text = `السلام عليكم، أبي أأكد طلبي رقم ${order.orderNumber}`;
  const href = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(text)}`;

  return (
    <div className="guest-keep-box confirm-wa" role="status">
      <span className="pay-notice-badge">{tx("One step left", "باقي خطوة وحدة")}</span>
      <h3>{tx("Confirm your order on WhatsApp", "أكّد طلبك بالواتساب")}</h3>
      <p>
        {tx(
          "Send us the ready message from the same phone number you used in the order. We ship as soon as it arrives.",
          "أرسل لنا الرسالة الجاهزة من نفس رقم الجوال اللي كتبته في الطلب، ونشحن طلبك أول ما توصلنا."
        )}
      </p>
      <a className="primary full wa-confirm-btn" href={href} target="_blank" rel="noreferrer">
        {tx("Confirm on WhatsApp", "أكّد الطلب بالواتساب")}
      </a>
      <p className="small">
        {tx(
          "Orders that are not confirmed are not shipped.",
          "الطلب ما ينشحن إلا بعد التأكيد."
        )}
      </p>
    </div>
  );
}
