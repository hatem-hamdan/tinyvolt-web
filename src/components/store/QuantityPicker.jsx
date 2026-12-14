import { useState } from "react";
import { t } from "../../i18n";

export function QuantityPicker({ quantity, onChange, disabled, max = 1, reason }) {
  const [bumpId, setBumpId] = useState(0);
  const atMax = !disabled && quantity >= max;

  function increase() {
    if (disabled) {
      return;
    }

    if (quantity >= max) {
      setBumpId((value) => value + 1);
      return;
    }

    onChange(Math.min(max, quantity + 1));
  }

  return (
    <div>
      <div className="field-label">{t("Quantity")}</div>
      <div className="quantity">
        <button
          type="button"
          disabled={disabled || quantity <= 1}
          onClick={() => onChange(Math.max(1, quantity - 1))}
          aria-label="Decrease quantity"
        >
          −
        </button>
        <b>{quantity}</b>
        <button type="button" disabled={disabled} onClick={increase} aria-label="Increase quantity">
          +
        </button>
      </div>
      {atMax && reason ? (
        <StockReason key={bumpId} stock={max} title={reason.title} body={reason.body} bumped={bumpId > 0} />
      ) : null}
    </div>
  );
}

export function StockReason({ stock, title, body, bumped }) {
  return (
    <div className={bumped ? "stock-reason bump" : "stock-reason"} role="status">
      <span className="count">{stock}</span>
      <div>
        <b>{title}</b>
        <p>{body}</p>
      </div>
    </div>
  );
}
