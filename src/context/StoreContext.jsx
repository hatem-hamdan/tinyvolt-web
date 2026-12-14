import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getAuthConfig, getMe } from "../api/authApi";
import { recordCart, recordVisit } from "../api/orderApi";
import { clearStoredSession, readStoredSession, wakeApi, writeStoredSession } from "../api/client";
import { getProducts } from "../api/productApi";
import { getStorefront, setStorefront as saveStorefront } from "../api/storefrontApi";
import {
  FALLBACK_VARIANTS,
  PRODUCT_DESCRIPTION,
  PRODUCT_NAME,
  fallbackMiniProduct,
  findVariant,
  isMiniProduct,
  productImage,
  bundleDiscount,
  shippingCost,
  stockOf,
  unitPrice,
} from "../data/catalog";
import { isArabic } from "../i18n";
import { contentId, trackTikTok } from "../tiktok";

const StoreContext = createContext(null);
const STOREFRONT_KEY = "tinyvolt_storefront";
const CART_KEY = "tinyvolt_cart";

function readStoredStorefront() {
  try {
    const mode = localStorage.getItem(STOREFRONT_KEY);
    if (mode === "mini" || mode === "main") {
      return mode;
    }
  } catch {
    // Ignore private-mode storage failures.
  }

  return "main";
}

function writeStoredStorefront(mode) {
  if (mode !== "mini" && mode !== "main") {
    return;
  }

  try {
    localStorage.setItem(STOREFRONT_KEY, mode);
  } catch {
    // Ignore private-mode storage failures.
  }
}

function readStoredCart() {
  try {
    const rows = JSON.parse(localStorage.getItem(CART_KEY));

    if (!Array.isArray(rows)) {
      return [];
    }

    return rows
      .filter((line) => line?.color && line?.capacity && Number(line.quantity) > 0)
      .map((line) => ({
        key: line.key || `${line.name || PRODUCT_NAME}|${line.color}|${line.capacity}`,
        name: line.name || PRODUCT_NAME,
        image: line.image || "",
        color: line.color,
        capacity: line.capacity,
        quantity: Math.max(1, Number(line.quantity) || 1),
        variantId: Number(line.variantId) || 0,
      }));
  } catch {
    return [];
  }
}

function initialCurrency() {
  if (isArabic) {
    return "SAR";
  }

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  return zone === "Europe/London" ? "GBP" : "USD";
}

function sessionFromAuth(auth) {
  return {
    name: auth.user.fullName,
    email: auth.user.email,
    provider: auth.user.provider,
    role: auth.user.role || "Customer",
    token: auth.token,
    expiresAt: auth.expiresAt,
  };
}

export function StoreProvider({ children }) {
  const [currency, setCurrency] = useState(initialCurrency);
  const [session, setSession] = useState(readStoredSession);
  const [cart, setCart] = useState(readStoredCart);
  const [products, setProducts] = useState([]);
  const [catalogNote, setCatalogNote] = useState("");
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [paypalClientId, setPaypalClientId] = useState("");
  const [googleClientId, setGoogleClientId] = useState("");
  const [bagOpen, setBagOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [storefront, setStorefrontState] = useState(readStoredStorefront);
  const [storefrontReady, setStorefrontReady] = useState(true);
  const [soldCount, setSoldCount] = useState(1842);
  const [rating, setRating] = useState(4.5);
  const [reviewCount, setReviewCount] = useState(readStoredStorefront() === "mini" ? 86 : 214);

  const mainProduct =
    products.find((item) => item.variants?.length && !isMiniProduct(item)) || {
      name: PRODUCT_NAME,
      description: PRODUCT_DESCRIPTION,
      variants: FALLBACK_VARIANTS,
    };
  const miniProduct = products.find(isMiniProduct) || fallbackMiniProduct();
  const activeProduct = storefront === "mini" ? miniProduct : mainProduct;
  const variants = activeProduct?.variants || [];
  const productName = activeProduct?.name || PRODUCT_NAME;
  const productDescription = activeProduct?.description || PRODUCT_DESCRIPTION;

  useEffect(() => {
    let active = true;
    let pending = 3;

    function finish() {
      pending -= 1;

      if (active && pending <= 0) {
        setCatalogLoading(false);
      }
    }

    const keep = window.setInterval(() => {
      wakeApi(2);
    }, 8 * 60 * 1000);

    if (session?.role !== "Admin") {
      recordVisit();
    }

    getProducts()
      .then((response) => {
        if (!active) {
          return;
        }

        const rows = Array.isArray(response.data) ? response.data : [];

        if (rows.length) {
          setProducts(rows);
          setCatalogNote("");
        }
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        if (error.response?.status !== 404) {
          setCatalogNote("The store could not load live prices. Refresh the page and try again.");
        }
      })
      .finally(finish);

    getStorefront()
      .then((response) => {
        if (!active) {
          return;
        }

        if (response.data?.mode === "mini" || response.data?.mode === "main") {
          writeStoredStorefront(response.data.mode);
          setStorefrontState(response.data.mode);
        }

        if (Number(response.data?.soldCount) > 0) {
          setSoldCount(Number(response.data.soldCount));
        }

        if (Number(response.data?.rating) > 0) {
          setRating(Number(response.data.rating));
        }

        if (Number(response.data?.reviewCount) > 0) {
          setReviewCount(Number(response.data.reviewCount));
        }
      })
      .catch(() => {})
      .finally(finish);

    getAuthConfig()
      .then((response) => {
        if (!active) {
          return;
        }

        setGoogleClientId(response.data.googleClientId || "");
        setPaypalClientId(response.data.paypalClientId || "");
      })
      .catch(() => {})
      .finally(finish);

    return () => {
      active = false;
      window.clearInterval(keep);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore private-mode storage failures.
    }
  }, [cart]);

  const refreshCatalog = useCallback(async function refreshCatalog() {
    try {
      const response = await getProducts();
      const rows = Array.isArray(response.data) ? response.data : [];

      if (!rows.length) {
        return null;
      }

      setProducts(rows);
      const allVariants = rows.flatMap((item) => item.variants || []);

      if (!allVariants.length) {
        return null;
      }

      let nextCart = [];
      let keptCart = [];
      setCart((current) => {
        keptCart = current;
        nextCart = current
          .map((line) => {
            const variant = findVariant(allVariants, line.color, line.capacity);
            const limit = variant ? stockOf(allVariants, line.color, line.capacity) : line.quantity;
            return {
              ...line,
              quantity: Math.min(line.quantity, Math.max(0, limit)),
              variantId: variant?.variantID || line.variantId,
            };
          })
          .filter((line) => line.quantity > 0);
        return nextCart.length ? nextCart : current;
      });
      return { cart: nextCart.length ? nextCart : keptCart, variants: allVariants };
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!session) {
      return undefined;
    }

    let active = true;

    getMe()
      .then((response) => {
        if (!active || !response.data) {
          return;
        }

        setSession((current) => {
          if (!current) {
            return current;
          }

          const next = {
            ...current,
            role: response.data.role || "Customer",
            name: response.data.fullName || current.name,
            email: response.data.email || current.email,
          };
          writeStoredSession(next);
          return next;
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [session?.token]);

  useEffect(() => {
    const onSignedOut = () => setSession(null);
    window.addEventListener("tinyvolt-signed-out", onSignedOut);
    return () => window.removeEventListener("tinyvolt-signed-out", onSignedOut);
  }, []);

  function saveSession(auth) {
    const next = sessionFromAuth(auth);
    writeStoredSession(next);
    setSession(next);
    setAuthOpen(false);
  }

  function signOut() {
    clearStoredSession();
    setSession(null);

    if (window.google?.accounts) {
      window.google.accounts.id.disableAutoSelect();
    }
  }

  function addToBag(color, capacity, quantity, options) {
    const limit = stockOf(variants, color, capacity);

    if (limit < 1) {
      return;
    }

    const variant = findVariant(variants, color, capacity);
    const owner = [mainProduct, miniProduct].find((item) =>
      item?.variants?.some((row) => row.color === color && row.capacity === capacity)
    );
    const name = owner?.name || PRODUCT_NAME;
    const key = `${name}|${color}|${capacity}`;
    const nextQuantity = Math.min(limit, Math.max(1, quantity));

    setCart((current) => {
      const existing = current.find((line) => line.key === key);

      if (existing) {
        return current.map((line) =>
          line.key === key
            ? { ...line, quantity: Math.min(limit, line.quantity + nextQuantity), variantId: variant?.variantID || line.variantId }
            : line
        );
      }

      return [
        ...current,
        {
          key,
          name,
          image: productImage(name),
          color,
          capacity,
          quantity: nextQuantity,
          variantId: variant?.variantID || 0,
        },
      ];
    });
    if (!options?.quiet) {
      setBagOpen(true);
    }

    const variantId = variant?.variantID || 0;
    const price = unitPrice(variant, currency);

    trackTikTok("AddToCart", {
      currency,
      value: price * nextQuantity,
      contents: [
        {
          id: contentId(color, capacity),
          name: `${name} ${color} ${capacity}`,
          quantity: nextQuantity,
          price,
        },
      ],
    });

    if (variantId > 0) {
      recordCart({ variantID: variantId, quantity }).catch(() => {});
      return;
    }

    refreshCatalog().then((live) => {
      const ready = findVariant(live?.variants || [], color, capacity);
      if (ready?.variantID > 0) {
        recordCart({ variantID: ready.variantID, quantity: nextQuantity }).catch(() => {});
      }
    });
  }

  function changeLine(key, delta) {
    setCart((current) =>
      current
        .map((line) => {
          if (line.key !== key) {
            return line;
          }

          return { ...line, quantity: Math.min(stockOf(variants, line.color, line.capacity), Math.max(0, line.quantity + delta)) };
        })
        .filter((line) => line.quantity > 0)
    );
  }

  function removeLine(key) {
    setCart((current) => current.filter((line) => line.key !== key));
  }

  async function switchStorefront(mode) {
    const next = mode === "mini" ? "mini" : "main";
    const response = await saveStorefront(next);
    const saved = response.data?.mode === "mini" ? "mini" : "main";
    writeStoredStorefront(saved);
    setStorefrontState(saved);
    setCart([]);
    setBagOpen(false);
  }

  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const itemsTotal = cart.reduce((sum, line) => {
    const variant = findVariant(variants, line.color, line.capacity);
    return sum + unitPrice(variant, currency) * line.quantity;
  }, 0);
  const shipping = cart.length ? shippingCost(itemCount, currency) : 0;
  const bundleOff = cart.length ? bundleDiscount(itemCount, currency) : 0;
  const amountDue = Math.max(0, itemsTotal - bundleOff + shipping);

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      session,
      saveSession,
      signOut,
      cart,
      addToBag,
      changeLine,
      removeLine,
      clearCart: () => setCart([]),
      variants,
      products,
      mainProduct,
      miniProduct,
      storefront,
      storefrontReady,
      soldCount,
      rating,
      reviewCount,
      switchStorefront,
      productName,
      productDescription,
      catalogNote,
      catalogLoading,
      refreshCatalog,
      paypalClientId,
      googleClientId,
      bagOpen,
      setBagOpen,
      authOpen,
      setAuthOpen,
      itemCount,
      itemsTotal,
      bundleOff,
      shipping,
      amountDue,
    }),
    [
      currency,
      session,
      cart,
      variants,
      products,
      mainProduct,
      miniProduct,
      storefront,
      storefrontReady,
      soldCount,
      rating,
      reviewCount,
      productName,
      productDescription,
      catalogNote,
      catalogLoading,
      paypalClientId,
      googleClientId,
      bagOpen,
      authOpen,
      itemCount,
      itemsTotal,
      bundleOff,
      shipping,
      amountDue,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error("useStore must be used inside StoreProvider");
  }

  return context;
}
