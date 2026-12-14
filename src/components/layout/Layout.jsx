import { lazy, Suspense, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { restoreClickParamsToUrl } from "../../attribution";
import { identifyTikTok, rememberTikTokClick, trackPage } from "../../tiktok";
import { useStore } from "../../context/StoreContext";
import { t } from "../../i18n";
import { Defer } from "../Defer";
import { Header } from "./Header";

const Footer = lazy(() => import("./Footer").then((module) => ({ default: module.Footer })));
const BagDrawer = lazy(() => import("./BagDrawer").then((module) => ({ default: module.BagDrawer })));
const AuthDialog = lazy(() => import("./AuthDialog").then((module) => ({ default: module.AuthDialog })));
const WhatsAppButton = lazy(() => import("./WhatsAppButton").then((module) => ({ default: module.WhatsAppButton })));

export function Layout() {
  const { catalogNote, session, bagOpen, authOpen } = useStore();
  const location = useLocation();
  const firstPage = useRef(true);

  useEffect(() => {
    const id = location.hash.replace("#", "");

    if (id) {
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);

      return () => window.clearTimeout(timer);
    }

    window.scrollTo(0, 0);
    return undefined;
  }, [location.hash, location.pathname]);

  useEffect(() => {
    restoreClickParamsToUrl();
    rememberTikTokClick();
    identifyTikTok(session?.email);

    if (firstPage.current) {
      firstPage.current = false;
      return;
    }

    trackPage();
  }, [location.pathname, location.search, session?.email]);

  return (
    <>
      <Header />
      {catalogNote ? <p className="store-note">{t(catalogNote)}</p> : null}
      <main className="wrap">
        <Outlet />
      </main>
      <Suspense fallback={null}>
        {bagOpen || authOpen ? (
          <>
            <BagDrawer />
            <AuthDialog />
          </>
        ) : (
          <Defer delay={500}>
            <BagDrawer />
            <AuthDialog />
          </Defer>
        )}
        <Defer delay={400}>
          <Footer />
        </Defer>
        <Defer delay={700}>
          <WhatsAppButton />
        </Defer>
      </Suspense>
    </>
  );
}
