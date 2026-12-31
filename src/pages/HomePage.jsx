import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Defer } from "../components/Defer";
import { SocialProof } from "../components/store/SocialProof";
import { useStore } from "../context/StoreContext";
import { HERO_IMAGE, stockSummary, unitPrice } from "../data/catalog";
import { isArabic, t, tx } from "../i18n";
import { contentId, trackTikTok } from "../tiktok";

const HomeBelow = lazy(() => import("./HomeBelow").then((module) => ({ default: module.HomeBelow })));

export function HomePage() {
  const { variants, currency, productName } = useStore();
  const location = useLocation();
  const viewed = useRef(false);
  const photoSlot = useRef(null);
  const jumpDown = ["#features", "#specs", "#reviews", "#faq"].includes(location.hash);
  // Lowest price among what can still be ordered (once the 2000 sells out this becomes the 4000's).
  const available = variants.filter((variant) => Number(variant.stock) > 0);
  const priced = available.length ? available : variants;
  const fromPrice = priced.length ? Math.min(...priced.map((variant) => unitPrice(variant, currency))) : 0;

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

    if (!image.getAttribute("src")?.includes("/images/a.")) {
      image.setAttribute("src", HERO_IMAGE);
    }

    slot.appendChild(image);
    image.removeAttribute("class");
    image.style.maxHeight = "42vh";
    image.style.objectFit = "contain";
    image.style.aspectRatio = "auto";
    image.style.width = "100%";
    image.style.height = "auto";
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
          <div className="eyebrow">{t("POCKET POWER")}</div>
          <h1>{t("Power that clips to your keys.")}</h1>
          {isArabic && fromPrice > 0 ? <div style={{ marginTop: 8, fontSize: 26, fontWeight: 800, color: "var(--accent)" }}>من {fromPrice} ر.س</div> : null}
        </div>
        <div className="hero-photo" ref={photoSlot} />
        <div className="hero-actions">
          <p>
            {t("A tiny power bank with Lightning and USB-C cables built in. Hang it on your keychain or bag and never run out at the wrong time.")}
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
            {t("Lightning + USB-C built in")} · {stockSummary(variants)}
          </div>
          <div className="small" style={{ marginTop: 8, fontWeight: 700 }}>
            {tx("2000mAh 79 SAR · 4000mAh 99 SAR. Two 4000mAh pieces for 149 SAR.", "2000mAh بـ 79 ريال · 4000mAh بـ 99 ريال · وقطعتين 4000mAh بـ 149 ريال")}
          </div>
        </div>
      </section>

      <div className="strip">
        <div>
          <b>{t("2 sizes")}</b>
          {t("2000 & 4000 mAh")}
        </div>
        <div>
          <b>{t("Lightning + USB-C")}</b>
          {t("Cables built in")}
        </div>
        <div>
          <b>{t("Keychain ring")}</b>
          {t("Clips to keys & bags")}
        </div>
        <div>
          <b>{t("LED light")}</b>
          {t("Built-in flashlight")}
        </div>
      </div>

      {jumpDown ? (
        <Suspense fallback={null}>
          <HomeBelow />
        </Suspense>
      ) : (
        <Defer whenVisible>
          <Suspense fallback={null}>
            <HomeBelow />
          </Suspense>
        </Defer>
      )}
    </div>
  );
}
