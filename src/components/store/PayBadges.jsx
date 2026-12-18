// Payment methods the store really takes (Arabic store). Card brands match what our
// Tuwaiq Pay checkout offers. Apple Pay shows on Tuwaiq's page on Apple devices, so its badge
// only shows there too. Plain text badges, not copies of the brands' logos.
const CARDS = [
  { key: "mada", label: "مدى", className: "pay-badge mada" },
  { key: "applepay", label: "Apple Pay", className: "pay-badge apple" },
  { key: "visa", label: "VISA", className: "pay-badge visa" },
  { key: "master", label: "Mastercard", className: "pay-badge master" },
  { key: "amex", label: "AMEX", className: "pay-badge amex" },
];

// Apple Pay only works on Apple devices (iPhone, iPad, Mac).
export function onAppleDevice() {
  try {
    if (typeof window !== "undefined" && window.ApplePaySession) {
      return true;
    }

    const agent = navigator.userAgent || "";
    return /iPhone|iPad|iPod|Macintosh/.test(agent);
  } catch {
    return false;
  }
}

export function PayBadges({ withCod = false, title }) {
  const apple = onAppleDevice();

  return (
    <div className="pay-badges">
      {title ? <span className="pay-badges-title">{title}</span> : null}
      {apple ? <span className="pay-badge apple">Apple Pay</span> : null}
      {CARDS.map((card) => (
        <span key={card.key} className={card.className}>
          {card.label}
        </span>
      ))}
      {withCod ? <span className="pay-badge cod">💵 عند الاستلام</span> : null}
    </div>
  );
}
