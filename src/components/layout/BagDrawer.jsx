import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { StockReason } from "../store/QuantityPicker";
import { SecondPieceOffer } from "../store/SecondPieceOffer";
import { connectorLabel, findVariant, formatMoney, productImage, stockOf, stockReason, unitPrice } from "../../data/catalog";
import { arrivalLine } from "../../data/delivery";
import { isArabic, t, tx } from "../../i18n";

export function BagDrawer() {
  const navigate = useNavigate();
  const {
    bagOpen,
    setBagOpen,
    cart,
    changeLine,
    removeLine,
    currency,
    variants,
    productName,
    itemCount,
    itemsTotal,
    bundleOff,
    amountDue,
  } = useStore();
  const [limitKey, setLimitKey] = useState("");

  if (!bagOpen) {
    return null;
  }

  return (
    <div className="overlay">
      <button type="button" className="text-button" style={{ flex: 1 }} aria-label="Close bag" onClick={() => setBagOpen(false)} />
      <aside className="drawer">
        <button type="button" className="ghost compact drawer-close" onClick={() => setBagOpen(false)}>
          {t("Close")}
        </button>
        <h3 style={{ margin: 0 }}>{t("Your bag")}</h3>
        <div className="small">{tx(`${itemCount} item(s)`, `${itemCount} قطعة`)}</div>
        {cart.length === 0 ? (
          <p className="muted">{t("Your bag is empty. Pick a color, a capacity, and a quantity.")}</p>
        ) : (
          cart.map((line) => {
            const variant = findVariant(variants, line.color, line.capacity);
            const lineTotal = unitPrice(variant, currency) * line.quantity;
            const limit = stockOf(variants, line.color, line.capacity);
            const available = limit > 0;
            const reason = stockReason(limit, line.color, line.capacity);

            return (
              <div className="bag-line" key={line.key}>
                <img src={productImage(line.name || productName)} alt="" />
                <div className="grow">
                  <b>{t(line.name || productName)}</b>
                  <div className="small">
                    {t(line.color)} · {t(connectorLabel(line.capacity))}
                    {available ? "" : ` · ${t("Sold out")}`}
                  </div>
                  <div className="quantity">
                    <button type="button" onClick={() => changeLine(line.key, -1)}>
                      −
                    </button>
                    <b>{line.quantity}</b>
                    <button
                      type="button"
                      onClick={() => {
                        if (line.quantity >= limit) {
                          setLimitKey(line.key);
                          return;
                        }

                        setLimitKey("");
                        changeLine(line.key, 1);
                      }}
                    >
                      +
                    </button>
                  </div>
                  {limitKey === line.key ? <StockReason stock={limit} title={reason.title} body={reason.body} bumped /> : null}
                </div>
                <div>
                  <b>{formatMoney(lineTotal, currency)}</b>
                  <br />
                  <button type="button" className="text-button" onClick={() => removeLine(line.key)}>
                    {t("Remove")}
                  </button>
                </div>
              </div>
            );
          })
        )}
        {isArabic && itemCount === 1 && cart[0] && String(cart[0].capacity || "").includes("4000") &&
        stockOf(variants, cart[0].color, cart[0].capacity) > 1 ? (
          <SecondPieceOffer
            unit={unitPrice(findVariant(variants, cart[0].color, cart[0].capacity), currency)}
            currency={currency}
            label="أضف الثانية بـ"
            onAdd={() => changeLine(cart[0].key, 1)}
          />
        ) : null}
        {cart.length > 0 && isArabic ? (
          <p className="arrival-line">
            {arrivalLine()}
            <span> · {tx("Delivery in 1–5 days", "التوصيل من يوم إلى 5 أيام")}</span>
          </p>
        ) : null}
        {bundleOff ? (
          <div className="total-row">
            <span>{tx("Two-item discount", "خصم قطعتين")}</span>
            <span>− {formatMoney(bundleOff, currency)}</span>
          </div>
        ) : null}
        <div className="total-row">
          <span>{t("Total")}</span>
          <span>{formatMoney(cart.length ? amountDue : 0, currency)}</span>
        </div>
        <button
          type="button"
          className="primary full"
          disabled={cart.length === 0 || cart.some((line) => stockOf(variants, line.color, line.capacity) < line.quantity)}
          onClick={() => {
            setBagOpen(false);
            navigate("/checkout");
          }}
        >
          {cart.some((line) => stockOf(variants, line.color, line.capacity) < line.quantity) ? t("Remove sold out items") : t("Checkout")}
        </button>
      </aside>
    </div>
  );
}
