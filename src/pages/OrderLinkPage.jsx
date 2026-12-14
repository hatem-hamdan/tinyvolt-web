import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getOrderByLink, rememberLastOrder } from "../api/orderApi";
import { Spinner } from "../components/Spinner";
import { t, tx } from "../i18n";

// Opens /o/NX-...?k=... : loads the order, saves it on this device, then shows the normal order page.
export function OrderLinkPage() {
  const { orderNumber } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    getOrderByLink(orderNumber, params.get("k") || "")
      .then((response) => {
        if (!active) {
          return;
        }

        const order = response.data;
        // From now on this device lists the order under "Your orders" by itself.
        rememberLastOrder(order.orderNumber, order.phone);
        navigate(`/orders/${order.orderNumber}`, { replace: true, state: { order } });
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [navigate, orderNumber, params]);

  if (!failed) {
    return <Spinner label={t("Loading your order…")} />;
  }

  return (
    <section className="receipt">
      <h2>{t("Could not open this order")}</h2>
      <p className="muted">
        {tx("This order link is not valid. Find your order with its number and phone.", "رابط الطلب غير صحيح. ابحث عن طلبك برقمه والجوال.")}
      </p>
      <Link className="primary" to="/orders">
        {tx("Find my order", "البحث عن طلبي")}
      </Link>
    </section>
  );
}
