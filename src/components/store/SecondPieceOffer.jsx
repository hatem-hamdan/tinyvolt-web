import { ARABIC_BUNDLE_OFF, formatMoney } from "../../data/catalog";

// Arabic store only: shows the second piece's price after the two-piece discount,
// e.g. "القطعة الثانية بـ ~~79~~ 50 ر.س -37%". The percent is for the second piece only.
export function SecondPieceOffer({ unit, currency, label, onAdd }) {
  const after = Math.max(0, unit - ARABIC_BUNDLE_OFF);
  const percent = unit > 0 ? Math.round((ARABIC_BUNDLE_OFF / unit) * 100) : 0;

  if (!unit || !percent) {
    return null;
  }

  return (
    <div className="second-offer">
      <span>{label}</span>
      <s>{formatMoney(unit, currency)}</s>
      <b>{formatMoney(after, currency)}</b>
      <em>-{percent}%</em>
      {onAdd ? (
        <button type="button" className="primary compact" onClick={onAdd}>
          أضف
        </button>
      ) : null}
    </div>
  );
}
