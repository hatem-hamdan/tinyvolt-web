import { Link } from "react-router-dom";
import { ReviewList } from "../components/store/ReviewList";
import { SocialProof } from "../components/store/SocialProof";
import { useStore } from "../context/StoreContext";
import { MINI_BOTH, MINI_KEYS, MINI_USE, formatMoney, stockSummary, unitPrice } from "../data/catalog";
import { t, tx } from "../i18n";

const FEATURES = [
  ["⚡", "1500mAh emergency charge", "Enough power for the moment your phone dies away from a wall."],
  ["🔌", "Lightning or Type-C", "Pick the connector you need. New iPhones use Type-C too."],
  ["🔑", "Clips to your keys", "A metal ring and clasp so it lives on your keys or bag."],
  ["🎨", "Black or pink", "Two colors. Same tiny body."],
];

const SPECS = [
  ["Capacity", "1500 mAh"],
  ["Connector", "Lightning or Type-C"],
  ["Colors", "Black or pink"],
  ["Attachment", "Keyring loop"],
  ["Size", "Pocket-sized"],
];

export function MiniHomeBelow() {
  const { variants, currency, productName } = useStore();
  const fromPrice = variants.length ? Math.min(...variants.map((variant) => unitPrice(variant, currency))) : 0;

  return (
    <>
      <h2 className="section-title" id="features">
        {tx("Ready when your phone is not.", "جاهز لما جوالك يطفئ.")}
      </h2>
      <p className="section-copy">
        {tx("One tiny charger. The cable is already on it.", "شاحن صغير. الكيبل مدمج فيه.")}
      </p>
      <div className="features">
        {FEATURES.map(([icon, title, copy]) => (
          <article className="card feature" key={title}>
            <span>{icon}</span>
            <b>{t(title)}</b>
            <p>{t(copy)}</p>
          </article>
        ))}
      </div>

      <div className="life">
        <img className="photo" src={MINI_KEYS} alt="" loading="lazy" decoding="async" />
        <div>
          <div className="eyebrow">1500mAh</div>
          <h3>{tx("Lives on your keys.", "يبقى مع مفاتيحك.")}</h3>
          <p>
            {tx(
              "Clip it on and forget it until you need a top-up. Lightning or Type-C.",
              "علّقه وانساه إلى ما تحتاج شحنة. لايتنينج أو تايب سي."
            )}
          </p>
          <div className="ports">
            <span>{t("Lightning")}</span>
            <span>{t("Type-C")}</span>
          </div>
        </div>
      </div>

      <h2 className="section-title">{t("See it from every angle")}</h2>
      <p className="section-copy">
        {tx("On your keys, charging, and both colors.", "على المفاتيح، وهو يشحن، وباللونين.")}
      </p>
      <div className="angles">
        {[MINI_KEYS, MINI_USE, MINI_BOTH].map((src) => (
          <img className="photo" key={src} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>

      <h2 className="section-title">{t("Pick yours")}</h2>
      <div className="pick-card">
        <img className="photo" src={MINI_BOTH} alt="" loading="lazy" decoding="async" />
        <b style={{ display: "block", margin: "12px 0 2px", fontSize: 19 }}>{t(productName)}</b>
        <SocialProof centered />
        <div className="small">{stockSummary(variants)}</div>
        <div className="price" style={{ margin: "6px 0 14px" }}>
          {tx("From", "يبدأ من")} {formatMoney(fromPrice, currency)}
        </div>
        <Link className="primary full" to="/product">
          {t("View product")}
        </Link>
      </div>

      <h2 className="section-title" id="specs">
        {t("Specs")}
      </h2>
      <div className="specs">
        {SPECS.map(([label, value]) => (
          <div className="spec-row" key={label}>
            <span>{t(label)}</span>
            <b>{t(value)}</b>
          </div>
        ))}
      </div>

      <ReviewList product="mini" />

      <h2 className="section-title" id="faq">
        {t("FAQ")}
      </h2>
      <details className="faq-item">
        <summary>{tx("Which connector should I pick?", "أي منفذ أختار؟")}</summary>
        <p>{tx("Lightning for older iPhones. Type-C for newer iPhones and Android.", "لايتنينج للآيفون القديم. تايب سي للآيفون الجديد والأندرويد.")}</p>
      </details>
      <details className="faq-item">
        <summary>{t("Do you ship to the US and the UK?")}</summary>
        <p>{t("Yes. One item ships for $7 or £5.50. Two or more ship free.")}</p>
      </details>
      <details className="faq-item">
        <summary>{tx("What if it does not work?", "ماذا أفعل إذا لم يعمل المنتج؟")}</summary>
        <p>
          {tx(
            "3 days from delivery. We replace a faulty piece. Returns are not accepted if it works.",
            "خلال 3 أيام من الاستلام. نستبدل القطعة المعيبة. لا يُقبل الاسترجاع إذا كان المنتج يعمل."
          )}{" "}
          <a href="/returns-policy">{tx("Returns & exchange", "الاسترجاع والاستبدال")}</a>
        </p>
      </details>
    </>
  );
}
