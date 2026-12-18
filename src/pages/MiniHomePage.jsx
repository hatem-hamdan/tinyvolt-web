import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Defer } from "../components/Defer";
import { SocialProof } from "../components/store/SocialProof";
import { useStore } from "../context/StoreContext";
import { stockSummary, unitPrice } from "../data/catalog";
import { t, tx } from "../i18n";
import { contentId, trackTikTok } from "../tiktok";

const MiniHomeBelow = lazy(() => import("./MiniHomeBelow").then((module) => ({ default: module.MiniHomeBelow })));

export function MiniHomePage() {
  const { variants, currency, productName } = useStore();
  const location = useLocation();
  const viewed = useRef(false);
  const photoSlot = useRef(null);
  const jumpDown = ["#features", "#specs", "#reviews", "#faq"].includes(location.hash);
  const fromPrice = variants.length ? Math.min(...variants.map((variant) => unitPrice(variant, currency))) : 0;

  useEffect(() => {
    if (viewed.current || !variants.length || !Number.isFinite(fromPrice) || fromPrice <= 0) {
      return;
    }

    viewed.current = true;
    const first = variants[0];
    trackTikTok("ViewContent", {
      currency,
      value: fromPrice,
      contents: [
        {
          id: contentId(first.color, first.capacity),
          name: productName,
          quantity: 1,
          price: fromPrice,
        },
      ],
    });
  }, [currency, fromPrice, productName, variants]);

  useLayoutEffect(() => {
    const image = document.getElementById("hero-img");
    const boot = document.getElementById("boot");
    const slot = photoSlot.current;

    if (!image || !slot) {
      return undefined;
    }

    if (!image.getAttribute("src")?.includes("/images/mini/")) {
      image.setAttribute("src", "/images/mini/p1.webp");
    }

    slot.appendChild(image);
    image.className = "photo";
    if (boot) {
      boot.hidden = true;
    }

    return () => {
      if (boot) {
        boot.appendChild(image);
        boot.hidden = true;
      }
    };
  }, []);

  useEffect(() => {
    if (!jumpDown) {
      return undefined;
    }

    const id = location.hash.replace("#", "");
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);

    return () => window.clearTimeout(timer);
  }, [jumpDown, location.hash]);

  return (
    <div className="mini-home">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">{t("Emergency keychain charger")}</div>
          <h1>{t("Mini Power Bank")}</h1>
        </div>
        <div className="hero-photo" ref={photoSlot} />
        <div className="hero-actions">
          <p>
            {tx(
              "A 1500mAh keychain charger with a built-in cable. Lightning or Type-C. Black or pink.",
              "شاحن طوارئ 1500mAh يتعلق في مفاتيحك. لايتنينج أو تايب سي. أسود أو زهري."
            )}
          </p>
          <SocialProof />
          <div className="inline-row">
            <Link className="primary" to="/product">
              {t("Shop now")}
            </Link>
            <Link className="ghost" to="/#features">
              {t("See features")}
            </Link>
          </div>
          <div className="small" style={{ marginTop: 14 }}>
            {t("1500mAh · Lightning or Type-C")} · {stockSummary(variants)}
          </div>
          <div className="small" style={{ marginTop: 8, fontWeight: 700 }}>
            {tx("Online pay: free delivery. Cash on delivery: 10 SAR.", "دفع إلكتروني: توصيل مجاني. عند الاستلام: 10 ر.س.")}
          </div>
        </div>
      </section>

      <div className="strip">
        <div>
          <b>1500mAh</b>
          {t("Emergency charge")}
        </div>
        <div>
          <b>{t("Lightning")}</b>
          {t("or Type-C")}
        </div>
        <div>
          <b>{t("Keychain ring")}</b>
          {t("Clips to keys & bags")}
        </div>
        <div>
          <b>{t("Black")}</b>
          {tx("or pink", "أو زهري")}
        </div>
      </div>

      {jumpDown ? (
        <Suspense fallback={null}>
          <MiniHomeBelow />
        </Suspense>
      ) : (
        <Defer whenVisible>
          <Suspense fallback={null}>
            <MiniHomeBelow />
          </Suspense>
        </Defer>
      )}
    </div>
  );
}
