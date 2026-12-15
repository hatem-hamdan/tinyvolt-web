import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../../context/StoreContext";
import { formatMoney } from "../../data/catalog";
import { AccountMenu } from "./AccountMenu";
import { isArabic, t, tx } from "../../i18n";

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currency, setCurrency, itemCount, setBagOpen, session, setAuthOpen, storefront, switchStorefront } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ship = formatMoney(currency === "GBP" ? 5.5 : 7, currency);
  const isAdmin = session?.role === "Admin";

  async function onSwitch() {
    if (switching) {
      return;
    }

    setSwitching(true);

    try {
      await switchStorefront(storefront === "mini" ? "main" : "mini");
      navigate("/");
    } catch {
      setSwitching(false);
      return;
    }

    setSwitching(false);
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  function goHomeSection(id) {
    closeMenu();

    if (location.pathname === "/") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    navigate(`/#${id}`);
  }

  return (
    <>
      {isAdmin ? (
        <div className="admin-bar">
          <Link className="admin-board-link" to="/admin" onClick={closeMenu}>
            {t("Admin board")}
          </Link>
          <button type="button" className="ghost compact admin-switch" disabled={switching} onClick={onSwitch}>
            {storefront === "mini" ? t("Back to main product") : t("Switch to 1500mAh")}
          </button>
        </div>
      ) : null}
      <div className="announcement">
        {tx(
          `Shipping ${ship} to the US and UK · Free when you buy 2`,
          "🚚 توصيل مجاني مع الدفع الإلكتروني · خصم 19 ريال على قطعتين"
        )}
      </div>
      <header className={menuOpen ? "header menu" : "header"}>
        <div className="brand-row">
          <Link className="logo" to="/" onClick={closeMenu}>
            Nexuvo<i>Saudi</i>
          </Link>
          <button
            type="button"
            className="ghost compact menu-button"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t("Close") : t("Menu")}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{menuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
        <nav className="nav-links">
          <a href="/#features" onClick={(event) => { event.preventDefault(); goHomeSection("features"); }}>
            {t("Features")}
          </a>
          <a href="/#specs" onClick={(event) => { event.preventDefault(); goHomeSection("specs"); }}>
            {t("Specs")}
          </a>
          <a href="/#reviews" onClick={(event) => { event.preventDefault(); goHomeSection("reviews"); }}>
            {t("Reviews")}
          </a>
          <a href="/#faq" onClick={(event) => { event.preventDefault(); goHomeSection("faq"); }}>
            {t("FAQ")}
          </a>
          <Link to="/orders" onClick={closeMenu}>
            {t("Your orders")}
          </Link>
        </nav>
        <div className="header-actions header-slot">
          {isArabic ? null : (
            <span className="currency">
              <button type="button" className={currency === "USD" ? "on" : ""} onClick={() => setCurrency("USD")}>
                USD $
              </button>
              <button type="button" className={currency === "GBP" ? "on" : ""} onClick={() => setCurrency("GBP")}>
                GBP £
              </button>
            </span>
          )}
          <button type="button" className="ghost compact" onClick={() => setBagOpen(true)}>
            {t("Bag")}
            {itemCount > 0 ? <span className="bag-count">{itemCount}</span> : null}
          </button>
          {session ? (
            <button type="button" className="ghost compact account" onClick={() => setAccountOpen((open) => !open)}>
              <span className="avatar">{session.name.trim().charAt(0).toUpperCase()}</span>
              <span className="account-name">{session.name.split(" ")[0]}</span>
            </button>
          ) : (
            <button type="button" className="ghost compact" onClick={() => setAuthOpen(true)}>
              {t("Sign in")}
            </button>
          )}
          {accountOpen && session ? <AccountMenu onClose={() => setAccountOpen(false)} /> : null}
        </div>
      </header>
    </>
  );
}
