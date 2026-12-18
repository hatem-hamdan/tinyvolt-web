import { useEffect, useRef, useState } from "react";
import { PayBadges } from "../store/PayBadges";
import { Link } from "react-router-dom";
import { SHOW_REVIEWS } from "../../data/reviews";
import { isArabic, t, tx } from "../../i18n";

const PHONE = "+966 56 678 6181";
const WHATSAPP = "https://wa.me/966566786181";
const SEAL_URL =
  "https://eauthenticate.saudibusiness.gov.sa/EAuthSealApi/seal?token=T25xSHhzRFhNSFJHYisrbW9RTU45QT09&lang=ar&pos=bottom";

const SEAL_SMALL = { width: 127, height: 44 };

// The seal frame posts { sbcSeal: true, width, height } when it opens or closes.
// The corner seal is resized by the official script; this one is resized here.
function useSealSize(frameRef) {
  const [size, setSize] = useState(SEAL_SMALL);

  useEffect(() => {
    function onMessage(event) {
      const fromSeal = String(event.origin).endsWith("saudibusiness.gov.sa");
      const fromThisFrame = frameRef.current && event.source === frameRef.current.contentWindow;

      if (!fromSeal || !fromThisFrame || !event.data?.sbcSeal) {
        return;
      }

      const width = Number(event.data.width) || SEAL_SMALL.width;
      const height = Number(event.data.height) || SEAL_SMALL.height;
      setSize({ width, height });
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameRef]);

  return size;
}

export function Footer() {
  const sealFrame = useRef(null);
  const sealSize = useSealSize(sealFrame);
  const sealOpen = sealSize.width > SEAL_SMALL.width || sealSize.height > SEAL_SMALL.height;
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-col">
          <Link className="logo" to="/">
            Nexuvo<i>Saudi</i>
          </Link>
          <p>
            {tx(
              "A Saudi store for emergency keychain chargers. Ready when your phone dies away from a wall.",
              "متجر سعودي لشواحن الطوارئ المتعلقة في المفاتيح. جاهز لما الجوال يطفئ وأنت برا."
            )}
          </p>
        </div>
        <div className="footer-col">
          <b>{tx("Quick links", "روابط سريعة")}</b>
          <Link to="/product">{t("View product")}</Link>
          {SHOW_REVIEWS ? <Link to="/#reviews">{t("Reviews")}</Link> : null}
          <Link to="/#faq">{t("FAQ")}</Link>
        </div>
        <div className="footer-col">
          <b>{tx("About us", "من نحن")}</b>
          <Link to="/about">{tx("Our story", "قصتنا")}</Link>
          <Link to="/shipping-info">{tx("Shipping", "الشحن والتوصيل")}</Link>
          <Link to="/returns-policy">{tx("Returns & exchange", "الاسترجاع والاستبدال")}</Link>
          <Link to="/terms">{tx("Terms & conditions", "الشروط والأحكام")}</Link>
          <Link to="/licenses">{tx("Licenses & verification", "التراخيص والتوثيق")}</Link>
          <Link to="/privacy">{tx("Privacy", "سياسة الخصوصية")}</Link>
        </div>
        <div className="footer-col">
          <b>{tx("Contact", "تواصل معنا")}</b>
          <a
            href={WHATSAPP}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            style={{ color: "var(--accent)", fontSize: 16, fontWeight: 800, whiteSpace: "nowrap", unicodeBidi: "isolate" }}
          >
            {PHONE}
          </a>
        </div>
      </div>

      <div className="footer-trust">
        <div className="footer-motheq">
          {/* The official Saudi Business Center seal, the same one as in the corner.
              It opens the certificate with a fresh link each time; a saved link expires. */}
          {/* Keeps the footer from jumping while the seal floats open. */}
          <div style={{ width: SEAL_SMALL.width, height: SEAL_SMALL.height }}>
            <iframe
              ref={sealFrame}
              src={SEAL_URL}
              title={tx("Verified store", "متجر موثق")}
              loading="lazy"
              scrolling="no"
              style={
                sealOpen
                  ? {
                      border: 0,
                      width: sealSize.width,
                      height: sealSize.height,
                      maxWidth: "calc(100vw - 24px)",
                      maxHeight: "calc(100vh - 24px)",
                      position: "fixed",
                      left: "50%",
                      bottom: 12,
                      transform: "translateX(-50%)",
                      zIndex: 2147483001,
                    }
                  : { border: 0, width: SEAL_SMALL.width, height: SEAL_SMALL.height, maxWidth: "100%" }
              }
            />
          </div>
          <span className="footer-motheq-hint">
            {tx("Click to view the official store verification.", "اضغط لعرض توثيق المتجر الرسمي.")}
          </span>
        </div>
        {isArabic ? <PayBadges withCod /> : null}
      </div>

      <div className="footer-copy">© 2026 NexuvoSaudi — {tx("All rights reserved.", "جميع الحقوق محفوظة.")}</div>
    </footer>
  );
}
