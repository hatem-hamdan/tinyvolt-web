// Payment methods the store really takes (Arabic store), shown to every visitor.
// Apple Pay appears on Tuwaiq's payment page on Apple devices; the badge shows to everyone,
// since a visitor may browse on one phone and pay on another.
import { ARABIC_COD_ENABLED } from "../../data/catalog";

// Plain text badges, not copies of the brands' logos.
const CARDS = [
  { key: "mada", label: "مدى", className: "pay-badge mada" },
  { key: "applepay", label: "Apple Pay", className: "pay-badge apple" },
  { key: "visa", label: "VISA", className: "pay-badge visa" },
  { key: "master", label: "Mastercard", className: "pay-badge master" },
  { key: "amex", label: "AMEX", className: "pay-badge amex" },
];

export function PayBadges({ withCod = false, title }) {
  return (
    <div className="pay-badges">
      {title ? <span className="pay-badges-title">{title}</span> : null}
      {CARDS.map((card) => (
        <span key={card.key} className={card.className}>
          {card.label}
        </span>
      ))}
      {withCod && ARABIC_COD_ENABLED ? <span className="pay-badge cod">💵 عند الاستلام</span> : null}
    </div>
  );
}
