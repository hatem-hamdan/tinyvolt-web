import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { getMyOrders, readSavedOrders, rememberLastOrder, trackOrder } from "../api/orderApi";
import { useStore } from "../context/StoreContext";
import { Spinner } from "../components/Spinner";
import { formatOrderTotal } from "../data/catalog";
import { isSaudiMobile } from "../data/saudiAddress";
import { isArabic, t, tx } from "../i18n";

export function OrdersPage() {
  const navigate = useNavigate();
  const { session } = useStore();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");
  const [lookupNumber, setLookupNumber] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setStatus("loading");

    loadOrders(session)
      .then((rows) => {
        if (!active) {
          return;
        }

        setOrders(rows);
        setStatus("ready");
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        setMessage(errorMessage(error, t("Could not load your orders.")));
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [session]);

  async function findOrder(event) {
    event.preventDefault();
    setLookupError("");

    const orderNumber = lookupNumber.trim();
    const phone = lookupPhone.trim();

    if (orderNumber.length < 4) {
      setLookupError(tx("Enter your order number.", "أدخل رقم الطلب."));
      return;
    }

    if (!phone || (isArabic && !isSaudiMobile(phone))) {
      setLookupError(tx("Enter the phone used at checkout.", "أدخل الجوال اللي استخدمته عند الطلب."));
      return;
    }

    setLookupBusy(true);

    try {
      const response = await trackOrder(orderNumber, phone);
      rememberLastOrder(response.data.orderNumber, phone);
      navigate(`/orders/${response.data.orderNumber}`, { state: { order: response.data } });
    } catch (error) {
      setLookupError(t(errorMessage(error, "Order not found.")));
    } finally {
      setLookupBusy(false);
    }
  }

  return (
    <section className="receipt">
      <div className="eyebrow">{t("ACCOUNT")}</div>
      <h2 className="page-heading">{t("Your orders")}</h2>
      {status === "ready" && orders.length > 0 ? (
        <p className="muted">{t("Tap an order to track it or start a return.")}</p>
      ) : null}
      {status === "loading" ? <Spinner label={t("Loading your orders…")} /> : null}
      {status === "error" ? <p className="form-error">{message}</p> : null}
      {status === "ready" && orders.length === 0 ? (
        <p className="muted">
          {tx(
            "Orders placed on this phone show here. You can also find an order with its number and phone.",
            "طلبات هذا الجهاز تظهر هنا. وتقدر أيضاً تسترجع طلب برقم الطلب والجوال."
          )}
        </p>
      ) : null}
      {status === "ready" ? (
        <div className="orders">
          {orders.map((order) => (
            <Link className="order-card" key={order.orderNumber} to={`/orders/${order.orderNumber}`} state={{ order }}>
              <b>{order.orderNumber}</b>
              <span className="small">{formatWhen(order.createdAt)}</span>
              <div>
                {order.items.map((item) => (
                  <div key={`${item.orderItemID}-${item.color}`}>
                    {t(item.color)} · {item.capacity} × {item.quantity}
                  </div>
                ))}
              </div>
              <div className="small">
                {t(order.status)} · {formatOrderTotal(order)}
              </div>
              <div className="small" style={{ color: "var(--accent)", fontWeight: 700, marginTop: 6 }}>
                {tx("Track · Request a return ←", "تتبّع الطلب · طلب استرجاع ←")}
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {status === "ready" && orders.length > 0 && !lookupOpen ? (
        <button type="button" className="text-button" style={{ marginTop: 16 }} onClick={() => setLookupOpen(true)}>
          {tx("Ordered on another phone? Find it here", "طلبت من جوال ثاني؟ ابحث عن طلبك")}
        </button>
      ) : null}

      {status !== "ready" || orders.length === 0 || lookupOpen ? (
      <form className="guest-lookup" onSubmit={findOrder}>
        <h3>{tx("Find an order", "البحث عن طلب")}</h3>
        <p className="muted">
          {tx(
            "Use the order number and the same phone number from checkout.",
            "استخدم رقم الطلب ونفس الجوال اللي كتبته عند الشراء."
          )}
        </p>
        <label className="field-label" htmlFor="lookup-order">
          {tx("Order number", "رقم الطلب")}
        </label>
        <input
          id="lookup-order"
          value={lookupNumber}
          onChange={(event) => setLookupNumber(event.target.value)}
          placeholder="NX-12345678"
          dir="ltr"
          autoComplete="off"
        />
        <label className="field-label" htmlFor="lookup-phone">
          {tx("Phone", "الجوال")}
        </label>
        <input
          id="lookup-phone"
          value={lookupPhone}
          onChange={(event) => setLookupPhone(event.target.value)}
          placeholder={isArabic ? "05xxxxxxxx" : "Phone"}
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
        />
        {lookupError ? <p className="form-error">{lookupError}</p> : null}
        <button type="submit" className="primary full" disabled={lookupBusy}>
          {lookupBusy ? t("Loading your order…") : tx("Find order", "عرض الطلب")}
        </button>
      </form>
      ) : null}
    </section>
  );
}

async function loadOrders(session) {
  const saved = readSavedOrders();
  const local = (
    await Promise.all(
      saved.map((row) =>
        trackOrder(row.orderNumber, row.phone)
          .then((response) => response.data)
          .catch(() => null)
      )
    )
  ).filter(Boolean);

  if (!session) {
    return local;
  }

  try {
    const response = await getMyOrders();
    return mergeOrders(response.data || [], local);
  } catch {
    return local;
  }
}

function mergeOrders(account, local) {
  const seen = new Set();
  return [...account, ...local].filter((order) => {
    if (seen.has(order.orderNumber)) {
      return false;
    }

    seen.add(order.orderNumber);
    return true;
  });
}

function formatWhen(value) {
  const text = String(value || "");
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
  return date.toLocaleString();
}
