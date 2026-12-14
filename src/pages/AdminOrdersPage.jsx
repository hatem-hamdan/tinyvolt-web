import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { getAdminOrders } from "../api/orderApi";
import { Spinner } from "../components/Spinner";
import { useStore } from "../context/StoreContext";
import { connectorLabel, formatMoney } from "../data/catalog";
import { t } from "../i18n";

export function AdminOrdersPage() {
  const { session, setAuthOpen } = useStore();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("saudi");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(session?.role === "Admin");

  useEffect(() => {
    if (session?.role !== "Admin") {
      return undefined;
    }

    let active = true;
    setLoading(true);

    getAdminOrders()
      .then((response) => {
        if (active) {
          setOrders(response.data || []);
        }
      })
      .catch((error) => {
        if (active) {
          setMessage(errorMessage(error, t("Could not load orders.")));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [session]);

  const visible = useMemo(() => orders.filter((order) => matchesFilter(order, filter)), [filter, orders]);

  if (!session) {
    return (
      <section className="receipt">
        <h2>{t("All orders")}</h2>
        <p className="muted">{t("Sign in with an admin account.")}</p>
        <button type="button" className="primary" onClick={() => setAuthOpen(true)}>
          {t("Sign in")}
        </button>
      </section>
    );
  }

  if (session.role !== "Admin") {
    return (
      <section className="receipt">
        <h2>{t("All orders")}</h2>
        <p className="muted">{t("This page is for the store admin.")}</p>
        <Link className="text-button" to="/">
          {t("← Back to store")}
        </Link>
      </section>
    );
  }

  return (
    <section className="receipt">
      <Link className="text-button" to="/">
        {t("← Back to store")}
      </Link>
      <h2 className="page-heading">{t("All orders")}</h2>
      <p className="muted">{t("Full customer and shipping details for every order.")}</p>
      <div className="inline-row" style={{ margin: "12px 0 18px", flexWrap: "wrap" }}>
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
      {message ? <p className="form-error">{message}</p> : null}
      {loading ? <Spinner label={t("Loading your orders…")} /> : null}
      {!loading && visible.length === 0 ? <p className="muted">{t("No orders in this list.")}</p> : null}
      <div className="orders">
        {visible.map((order) => (
          <article className="order-card" key={order.orderNumber}>
            <b>{order.orderNumber}</b>
            <div className="small">
              {t(productKind(order))} · {t(order.status)} · {payLabel(order.paymentMethod)} · {formatWhen(order.createdAt)}
            </div>
            <div>
              {t("Full name")}: {order.fullName}
            </div>
            <div>
              {t("Phone number")}: {order.phone || "—"}
            </div>
            <div>
              {t("Email")}: {order.email}
            </div>
            <div>
              {t("Region")}: {order.region || "—"}
            </div>
            <div>
              {t("City")}: {order.city}
            </div>
            <div>
              {t("Address")}: {order.addressLine}
            </div>
            <div>
              {t("Postal code")}: {order.postalCode && order.postalCode !== "00000" ? order.postalCode : "—"}
            </div>
            <div>
              {t("Country")}: {t(order.country) || order.country}
            </div>
            {order.items.map((item) => (
              <div key={item.orderItemID}>
                {t(item.productName || productFromCapacity(item.capacity))} · {t(item.color)} · {t(connectorLabel(item.capacity))} × {item.quantity} ·{" "}
                {formatMoney(item.lineTotal, order.currency)}
              </div>
            ))}
            <div className="small">
              {t("Shipping")}: {Number(order.shippingAmount) ? formatMoney(order.shippingAmount, order.currency) : t("Free")}
            </div>
            <div>
              {t("Total")}: {formatMoney(order.total, order.currency)}
            </div>
          </article>
        ))}
      </div>
    </section>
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
  if (method === "COD") {
    return t("Cash on delivery");
  }

  if (method === "TuwaiqPay") {
    return t("TuwaiqPay");
  }

  if (method === "Link") {
    return t("Pay now");
  }

  return method || "—";
}

function formatWhen(value) {
  const text = String(value || "");
  const date = new Date(/Z$|[+-]\d\d:\d\d$/.test(text) ? text : `${text}Z`);
  return date.toLocaleString();
}
