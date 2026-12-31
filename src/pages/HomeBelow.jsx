import { Link } from "react-router-dom";
import { ReviewList } from "../components/store/ReviewList";
import { SHOW_REVIEWS } from "../data/reviews";
import { SocialProof } from "../components/store/SocialProof";
import { useStore } from "../context/StoreContext";
import { GALLERY_IMAGES, HERO_IMAGE, LIFESTYLE_IMAGE, formatMoney, stockSummary, unitPrice } from "../data/catalog";
import { t, tx } from "../i18n";

const FEATURES = [
  ["🔌", "Cables built in", "Lightning and USB-C cables tuck into the body. Nothing extra to carry."],
  ["🔑", "Clips anywhere", "The keyring loop fits your keys, backpack, or gym bag."],
  ["🤏", "Tiny by design", "Pocket-sized, so it goes wherever your keys go."],
  ["🔦", "Built-in light", "An LED flashlight on the front edge for dark moments."],
];

const SPECS = [
  ["Capacity", "2000 mAh or 4000 mAh"],
  ["Connectors", "Built-in Lightning + USB-C"],
  ["Colors", ""],
  ["Attachment", "Keyring loop"],
  ["Light", "LED flashlight"],
  ["Size", "Pocket-sized"],
];

// The colors the store sells, e.g. "أسود · أبيض".
function colorList(variants) {
  return [...new Set((variants || []).map((variant) => variant.color))].map((color) => t(color)).join(" · ");
}

export function HomeBelow() {
  const { variants, currency, productName } = useStore();
  const fromPrice = variants.length ? Math.min(...variants.map((variant) => unitPrice(variant, currency))) : 0;

  return (
    <>
      <h2 className="section-title" id="features">
        {t("Small enough to forget. Handy when it counts.")}
      </h2>
      <p className="section-copy">{t("Everything you need to top up your phone, on your keys.")}</p>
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
        <img className="photo" src={LIFESTYLE_IMAGE} alt="" loading="lazy" decoding="async" />
        <div>
          <div className="eyebrow">{t("ONE POWER BANK · BOTH PORTS")}</div>
          <h3>{t("Charges iPhone and Android")}</h3>
          <p>{t("Lightning for iPhone, USB-C for Android and other USB-C devices. Pull out the cable you need and plug in.")}</p>
          <div className="ports">
            <span>Lightning</span>
            <span>USB-C</span>
          </div>
        </div>
      </div>

      <h2 className="section-title">{t("See it from every angle")}</h2>
      <p className="section-copy">{t("Matte finish, compact shape, built-in cables.")}</p>
      <div className="angles">
        {GALLERY_IMAGES.map((src) => (
          <img className="photo" key={src} src={src} alt="" loading="lazy" decoding="async" />
        ))}
      </div>

      <h2 className="section-title">{t("Pick yours")}</h2>
      <div className="pick-card">
        <img className="photo" src={HERO_IMAGE} alt="" loading="lazy" decoding="async" />
        <b style={{ display: "block", margin: "12px 0 2px", fontSize: 19 }}>{t(productName)}</b>
        <SocialProof centered />
        <div className="small">{stockSummary(variants)}</div>
        <div className="price" style={{ margin: "6px 0 6px" }}>
          {tx("From", "يبدأ من")} {formatMoney(fromPrice, currency)}
        </div>
        <div className="small" style={{ margin: "0 0 14px", fontWeight: 700 }}>
          {tx("2000mAh 79 SAR · 4000mAh 99 SAR. Two 4000mAh pieces for 149 SAR.", "2000mAh بـ 79 · 4000mAh بـ 99 · وقطعتين 4000 بـ 149")}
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
            <b>{label === "Colors" ? colorList(variants) : t(value)}</b>
          </div>
        ))}
      </div>

      {SHOW_REVIEWS ? <ReviewList /> : null}

      <h2 className="section-title" id="faq">
        {t("FAQ")}
      </h2>
      <details className="faq-item">
        <summary>{t("Which phones does it work with?")}</summary>
        <p>{t("Lightning cable for iPhone, USB-C cable for Android and other USB-C devices.")}</p>
      </details>
      <details className="faq-item">
        <summary>{t("Which capacity should I pick?")}</summary>
        <p>{tx("2000 mAh is 79 SAR. 4000 mAh is 99 SAR and holds more charge. Buy two 4000 mAh pieces and the second is 50 SAR, 149 SAR for both.", "2000mAh بـ 79 ريال، أخف للحمل اليومي. 4000mAh بـ 99 ريال ويشيل شحن أكثر. ولو أخذت قطعتين 4000mAh الثانية بـ 50 ريال، يعني القطعتين بـ 149 ريال.")}</p>
      </details>
      <details className="faq-item">
        <summary>{t("Do you ship to the US and the UK?")}</summary>
        <p>{t("Yes. One item ships for $7 or £5.50. Two or more ship free.")}</p>
      </details>
      <details className="faq-item">
        <summary>{tx("What is the return and exchange policy?", "ما هي سياسة الاسترجاع والاستبدال؟")}</summary>
        <p>
          {tx(
            "Within 7 days of delivery. A defect is replaced at our cost. Changed your mind? Return it unused in its packaging; the return shipping is on you. Full details on the returns page.",
            "خلال 7 أيام من الاستلام. إذا فيه عيب نستبدله على حسابنا. وإذا غيّرت رأيك، رجّعه بدون استخدام وبتغليفه الأصلي، وشحن الإرجاع عليك. التفاصيل في صفحة السياسة."
          )}{" "}
          <a href="/returns-policy">{tx("Returns & exchange", "الاسترجاع والاستبدال")}</a>
        </p>
      </details>
    </>
  );
}
