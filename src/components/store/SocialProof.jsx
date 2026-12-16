import { useStore } from "../../context/StoreContext";
import { FACTORY_RATING, FACTORY_REVIEWS, FACTORY_SOLD } from "../../data/catalog";
import { tx } from "../../i18n";
import { Stars } from "./Stars";

// The product's real rating and sales worldwide (the factory's numbers), never shown as the store's own. The store's own sample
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
        <span className="small">{tx(`${FACTORY_REVIEWS} reviews worldwide`, `${FACTORY_REVIEWS} تقييم عالمي`)}</span>
      </span>
      <span className="hot">
        {tx(
          `📦 35,000+ sold worldwide`,
          `📦 +35,000 قطعة مباعة عالمياً`
        )}
      </span>
    </div>
  );
}
