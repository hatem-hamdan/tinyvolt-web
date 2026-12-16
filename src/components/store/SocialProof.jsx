import { Link } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { MINI_REVIEW_TOTAL, REVIEW_TOTAL, SHOW_REVIEWS } from "../../data/reviews";
import { tx } from "../../i18n";
import { Stars } from "./Stars";

export function SocialProof({ centered = false }) {
  const { storefront, soldCount, rating, reviewCount } = useStore();

  if (!SHOW_REVIEWS) {
    return null;
  }

  const count = reviewCount || (storefront === "mini" ? MINI_REVIEW_TOTAL : REVIEW_TOTAL);
  const sold = Number(soldCount || 1842).toLocaleString("en-US");
  const score = Number(rating || 4.5);

  return (
    <div className="proof" style={centered ? { justifyContent: "center" } : undefined}>
      <Link to="/#reviews">
        <Stars value={score} />
        {score.toFixed(1)} <span className="small">{tx(`${count} reviews`, `${count} تقييم`)}</span>
      </Link>
      <span className="hot">{tx(`🔥 ${sold} bought`, `🔥 اشتراه ${sold}`)}</span>
    </div>
  );
}
