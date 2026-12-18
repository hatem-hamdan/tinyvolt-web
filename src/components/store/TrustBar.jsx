import { isArabic, tx } from "../../i18n";

const ITEMS = [
  ["Online pay · free delivery", "دفع إلكتروني · توصيل مجاني"],
  ["Cash on delivery · 10 SAR", "عند الاستلام · توصيل 10 ر.س"],
  ["Delivery in 1–5 days", "توصيل 1–5 أيام"],
];

export function TrustBar({ compact = false }) {
  if (!isArabic && compact) {
    return null;
  }

  return (
    <div className={compact ? "trust-bar compact" : "trust-bar"} role="note">
      {ITEMS.map(([en, ar], index) => (
        <span key={en}>
          {index ? <i aria-hidden="true">·</i> : null}
          {tx(en, ar)}
        </span>
      ))}
    </div>
  );
}
