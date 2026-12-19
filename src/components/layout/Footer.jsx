import { useCallback, useEffect, useRef, useState } from "react";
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

  return [size, setSize];
}

// Shown 80% size while open, so the card doesn't cover the whole phone screen.
const SEAL_OPEN_SCALE = 0.8;

function sealFrames() {
  return Array.from(document.querySelectorAll('iframe[src*="saudibusiness.gov.sa"]'));
}

// The open seal card lives in the Center's own frame, so a tap outside it never reaches it.
// A tap anywhere on our page while a card is open closes it: the frame is reloaded, which
// brings it back closed, and it's put back to its closed size. The seal itself is unchanged.
function useSealOutsideClose(resetFooterSize) {
  useEffect(() => {
    const open = new Map();
    const closedSize = new Map();

    function onMessage(event) {
      if (!String(event.origin).endsWith("saudibusiness.gov.sa") || !event.data?.sbcSeal) {
        return;
      }

      const frame = sealFrames().find((item) => item.contentWindow === event.source);
      if (!frame) {
        return;
      }

      const width = Number(event.data.width) || 0;
      const height = Number(event.data.height) || 0;

      if (!closedSize.has(frame)) {
        closedSize.set(frame, { width: frame.offsetWidth || width, height: frame.offsetHeight || height });
      }

      const small = closedSize.get(frame);
      const isOpen = width > small.width + 8 || height > small.height + 8;
      open.set(frame, isOpen);

      if (frame.closest(".sbc-verify-seal")) {
        frame.classList.toggle("sbc-seal-open", isOpen);
      }
    }

    function closeAll(event) {
      const openFrames = sealFrames().filter((frame) => open.get(frame));
      if (!openFrames.length) {
        return;
      }

      // This tap only closes the card; it doesn't also press what is under it.
      event.preventDefault();
      event.stopPropagation();

      openFrames.forEach((frame) => {
        const small = closedSize.get(frame);
        const src = frame.src;
        frame.classList.remove("sbc-seal-open");
        frame.src = src;
        if (small && frame.closest(".sbc-verify-seal")) {
          frame.style.width = `${small.width}px`;
          frame.style.height = `${small.height}px`;
        }
        open.set(frame, false);
      });

      resetFooterSize();
    }

    window.addEventListener("message", onMessage);
    document.addEventListener("pointerdown", closeAll, true);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("pointerdown", closeAll, true);
    };
  }, [resetFooterSize]);
}

export function Footer() {
  const sealFrame = useRef(null);
  const [sealSize, setSealSize] = useSealSize(sealFrame);
  const sealOpen = sealSize.width > SEAL_SMALL.width || sealSize.height > SEAL_SMALL.height;
  useSealOutsideClose(useCallback(() => setSealSize(SEAL_SMALL), [setSealSize]));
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
                      transform: `translateX(-50%) scale(${SEAL_OPEN_SCALE})`,
                      transformOrigin: "bottom center",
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
