import { useLocation } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { isArabic } from "../../i18n";

const WHATSAPP_NUMBER = "966566786181";
// A question, not an order: orders go through the site (the ad reporting and phone check live there).
const WHATSAPP_TEXT = "السلام عليكم، عندي سؤال عن شاحن الميدالية.";

export function WhatsAppButton() {
  const { pathname } = useLocation();
  const { bagOpen, authOpen } = useStore();

  if (!isArabic || !WHATSAPP_NUMBER || pathname.startsWith("/checkout") || pathname.startsWith("/product") || bagOpen || authOpen) {
    return null;
  }

  return (
    <a
      className="whatsapp-float"
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`}
      target="_blank"
      rel="noreferrer"
      aria-label="واتساب"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M20.5 3.5A11 11 0 0 0 2.1 16.8L1 23l6.4-1.1A11 11 0 0 0 20.5 3.5zm-8.5 17a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.8.6.6-3.7-.2-.3A9.1 9.1 0 1 1 12 20.5zm5-6.8c-.3-.1-1.6-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.4 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.5.2-.3a1.7 1.7 0 0 0 0-.6c0-.1-.6-1.5-.8-2s-.4-.5-.6-.5h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4 15 15 0 0 0 1.5.6 3.6 3.6 0 0 0 1.7.1 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3z"
        />
      </svg>
    </a>
  );
}
