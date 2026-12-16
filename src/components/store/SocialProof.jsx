import { useStore } from "../../context/StoreContext";
import { FACTORY_RATING, FACTORY_REVIEWS, FACTORY_SOLD } from "../../data/catalog";
import { tx } from "../../i18n";
import { Stars } from "./Stars";

// The factory's real rating and sales, labelled as the factory's. The store's own sample
// reviews and "bought" number stay off until real customers review (SHOW_REVIEWS).
export function SocialProof({ centered = false }) {
  const { storefront } = useStore();

  if (storefront === "mini") {
    return null;
  }

  return (
    <div className="proof" style={centered ? { justifyContent: "center" } : undefined}>
      <span>
        <Stars value={FACTORY_RATING} />
        {FACTORY_RATING.toFixed(1)}{" "}
        <span className="small">{tx(`${FACTORY_REVIEWS} factory reviews`, `${FACTORY_REVIEWS} تقييم للمصنّع`)}</span>
      </span>
      <span className="hot">
        {tx(
          `📦 ${FACTORY_SOLD.toLocaleString("en-US")}+ sold by the factory`,
          `📦 +${FACTORY_SOLD.toLocaleString("en-US")} قطعة مباعة من المصنّع`
        )}
      </span>
    </div>
  );
}
