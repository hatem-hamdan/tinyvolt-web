// Payment methods the store really takes (Arabic store). Card brands match what our
// Tuwaiq Pay checkout requests (TuwaiqPaySettings.PaymentMethods). No Apple Pay: not enabled.
// Plain text badges, not copies of the brands' logos.
const CARDS = [
  { key: "mada", label: "مدى", className: "pay-badge mada" },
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
      {withCod ? <span className="pay-badge cod">💵 عند الاستلام</span> : null}
    </div>
  );
}
