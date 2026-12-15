import { Link } from "react-router-dom";
import { t, tx } from "../../i18n";

const PHONE = "+966 56 678 6181";
const WHATSAPP = "https://wa.me/966566786181";
const MOTHEQ_URL =
  "https://eauthenticate.saudibusiness.gov.sa/certificate-details/0000343779?vt=1.WGT.1795678992.gR8Cz30fnUXD.QdZpXs1grfsYuH25QCQkBfYWjvnSXlW4C5hK9MvKPMo";

export function Footer() {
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
          <Link to="/#reviews">{t("Reviews")}</Link>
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
        <a
          className="footer-motheq"
          href={MOTHEQ_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={tx("View official store verification", "عرض توثيق المتجر الرسمي")}
        >
          <img src="/images/motheq-badge.png" alt={tx("Verified store", "متجر موثق")} width="220" height="52" loading="lazy" />
          <span className="footer-motheq-hint">
            {tx("Click to view the official store verification.", "اضغط لعرض توثيق المتجر الرسمي.")}
          </span>
        </a>
      </div>

      <div className="footer-copy">© 2026 NexuvoSaudi — {tx("All rights reserved.", "جميع الحقوق محفوظة.")}</div>
    </footer>
  );
}
