import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { errorMessage } from "../../api/client";
import { confirmTuwaiqPay, createCodOrder, rememberLastOrder, startTuwaiqPay } from "../../api/orderApi";
import { useStore } from "../../context/StoreContext";
import { ARABIC_COD_ENABLED, ARABIC_COD_SHIPPING_SAR, ARABIC_TUWAIQ_FEE_SAR, formatMoney } from "../../data/catalog";
import { contentId, readSnapClick, readSnapCookie, readTtclid, readTtp, trackTikTok } from "../../tiktok";
import { isArabic, t, tx } from "../../i18n";
import { WaitScreen } from "../Spinner";
import { PayBadges } from "../store/PayBadges";

function checkoutError(error, fallback) {
  return t(errorMessage(error, fallback));
}

function adsBody() {
  return {
    ttclid: readTtclid() || undefined,
    ttp: readTtp() || undefined,
    scClickId: readSnapClick() || undefined,
    scCookie1: readSnapCookie() || undefined,
    pageUrl: window.location.href.slice(0, 300),
  };
}

function trackPurchase(order, phone) {
  trackTikTok("Purchase", {
    eventId: order.orderNumber,
    currency: order.currency,
    value: Number(order.total),
    phone,
    contents: (order.items || []).map((item) => ({
      id: contentId(item.color, item.capacity),
      name: `${item.productName || ""} ${item.color} ${item.capacity}`.trim(),
      quantity: item.quantity,
      price: Number(item.unitPrice),
    })),
  });
}

// Set when we send the customer to Tuwaiq's page, cleared when an order is placed.
// If they come back to the checkout without paying, we offer cash on delivery.
const CARD_STARTED_KEY = "nx-card-started";

function markCardStarted(orderNumber) {
  try {
    sessionStorage.setItem(CARD_STARTED_KEY, orderNumber || "1");
  } catch {
    // Storage blocked: the offer just won't show after a full reload.
  }
}

function clearCardStarted() {
  try {
    sessionStorage.removeItem(CARD_STARTED_KEY);
  } catch {
    // Nothing to clear.
  }
}

function cardWasStarted() {
  try {
    return Boolean(sessionStorage.getItem(CARD_STARTED_KEY));
  } catch {
    return false;
  }
}

export function TamPaySlot({ orderBody, validate, payMethod, onPayMethod }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { clearCart } = useStore();
  const [busy, setBusy] = useState("");
  const [cardLeft, setCardLeft] = useState(() => isArabic && params.get("tuwaiq") !== "done" && cardWasStarted());

  // Coming back from Tuwaiq's page with the back button: the browser may restore this page
  // as it was left, still showing "Opening payment…". Clear that so the form can be used again.
  useEffect(() => {
    function onPageShow(event) {
      if (event.persisted) {
        setBusy("");
        if (isArabic && cardWasStarted()) {
          setCardLeft(true);
        }
      }
    }

    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  const [error, setError] = useState("");
  const confirming = useRef(false);

  useEffect(() => {
    if (params.get("tuwaiq") !== "done" || confirming.current) {
      return;
    }

    const orderNumber = params.get("order") || "";

    if (!orderNumber) {
      return;
    }

    confirming.current = true;
    setBusy("link");

    const phone = orderBody()?.phone || "";

    async function finish() {
      let lastError = "The payment is not confirmed yet.";

      for (let i = 0; i < 8; i += 1) {
        try {
          const response = await confirmTuwaiqPay({ orderNumber, phone: phone || undefined });
          rememberLastOrder(response.data.orderNumber, phone || response.data.phone);
          trackPurchase(response.data, phone || response.data.phone);
          await new Promise((resolve) => window.setTimeout(resolve, 400));
          clearCardStarted();
          clearCart();
          navigate(`/orders/${response.data.orderNumber}`, { state: { order: response.data, justPlaced: true } });
          return;
        } catch (err) {
          lastError = checkoutError(err, "The payment is not confirmed yet.");
          await new Promise((resolve) => window.setTimeout(resolve, 1500));
        }
      }

      confirming.current = false;
      setBusy("");
      setError(lastError);
      if (isArabic) {
        setCardLeft(true);
      }
    }

    finish();
  }, [clearCart, navigate, orderBody, params]);

  async function placeCod() {
    setError("");

    if (await validate()) {
      return;
    }

    setBusy("cod");

    try {
      const body = { ...orderBody(), ...adsBody() };
      const response = await createCodOrder(body);
      rememberLastOrder(response.data.orderNumber, body.phone);

      // Cash orders are counted as a sale only after the customer confirms on WhatsApp
      // (the server reports it then), so no purchase event here.
      await new Promise((resolve) => window.setTimeout(resolve, 400));
      clearCardStarted();
      clearCart();
      navigate(`/orders/${response.data.orderNumber}`, { state: { order: response.data, justPlaced: true } });
    } catch (err) {
      setBusy("");
      setError(checkoutError(err, "Could not place the order. Try again."));
    }
  }

  async function placeCard() {
    setError("");

    if (await validate()) {
      return;
    }

    setBusy("card");

    try {
      const body = { ...orderBody(), ...adsBody() };
      const response = await startTuwaiqPay(body);
      const link = response.data.paymentLink;

      if (!link) {
        throw new Error("missing link");
      }

      rememberLastOrder(response.data.orderNumber, body.phone);
      markCardStarted(response.data.orderNumber);
      window.location.assign(link);
      // If the page is still here a while later (back button, or the payment page didn't open),
      // let the customer use the form again.
      window.setTimeout(() => setBusy(""), 8000);
    } catch (err) {
      setBusy("");
      setError(checkoutError(err, "Could not start card payment. Try again."));
    }
  }

  return (
    <div className="pay-stack">
      {busy ? <WaitScreen label={busy === "card" ? t("Opening payment…") : t("Placing your order…")} /> : null}
      {error ? <p className="form-error">{error}</p> : null}

      {cardLeft && ARABIC_COD_ENABLED ? (
        <div className="card-left-offer" role="status">
          <b>ما اكتمل الدفع الإلكتروني؟</b>
          <span>كمّل طلبك بالدفع عند الاستلام، وتدفع للمندوب لما يوصلك. بياناتك محفوظة.</span>
          <button type="button" className="primary" onClick={() => {
              setError("");
              setCardLeft(false);
              onPayMethod("cod");
              window.setTimeout(() => {
                document.querySelector(".pay-stack > button.primary.full")?.scrollIntoView({ behavior: "smooth", block: "center" });
              }, 50);
            }}>
            كمّل بالدفع عند الاستلام
          </button>
        </div>
      ) : null}

      <div className="pay-methods" role="radiogroup" aria-label={tx("Payment method", "طريقة الدفع")}>
        <button
          type="button"
          className={payMethod === "card" ? "pay-method is-on" : "pay-method"}
          onClick={() => onPayMethod("card")}
          disabled={Boolean(busy)}
        >
          <span className="pay-method-title">{tx("Pay online", "دفع إلكتروني: مدى، Apple Pay أو البطاقة")}</span>
          <span className="pay-method-note">{tx("Free delivery · Visa / mada / Mastercard", `توصيل مجاني · رسوم خدمة ${ARABIC_TUWAIQ_FEE_SAR} ر.س · دفع آمن عن طريق طويق باي`)}</span>
          {isArabic ? <PayBadges /> : null}
        </button>
        {ARABIC_COD_ENABLED ? (
        <button
          type="button"
          className={payMethod === "cod" ? "pay-method is-on" : "pay-method"}
          onClick={() => onPayMethod("cod")}
          disabled={Boolean(busy)}
        >
          <span className="pay-method-title">{t("Cash on delivery")}</span>
          <span className="pay-method-note">
            {tx(
              ARABIC_COD_SHIPPING_SAR ? `Pay the courier · delivery ${formatMoney(ARABIC_COD_SHIPPING_SAR, "SAR")}` : "Pay the courier · free delivery · confirm on WhatsApp",
              ARABIC_COD_SHIPPING_SAR ? `تدفع للمندوب · توصيل ${ARABIC_COD_SHIPPING_SAR} ر.س` : "تدفع للمندوب · توصيل مجاني · تأكيد الطلب بالواتساب"
            )}
          </span>
        </button>
        ) : null}
      </div>

      {payMethod === "card" || !ARABIC_COD_ENABLED ? (
        <button type="button" className="primary full" onClick={placeCard} disabled={Boolean(busy)}>
          {tx("Continue to secure payment", "متابعة للدفع الآمن")}
        </button>
      ) : (
        <button type="button" className="primary full" onClick={placeCod} disabled={Boolean(busy)}>
          {t("Cash on delivery")}
        </button>
      )}
    </div>
  );
}
