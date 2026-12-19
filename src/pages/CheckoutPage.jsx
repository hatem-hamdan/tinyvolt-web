import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { PayPalSlot } from "../components/checkout/PayPalSlot";
import { TamPaySlot } from "../components/checkout/TamPaySlot";
import { useStore } from "../context/StoreContext";
import { ARABIC_TUWAIQ_FEE_SAR, MINI_PRODUCT_NAME, PRODUCT_NAME, checkoutShippingCost, connectorLabel, findVariant, formatMoney, limitedCopy, productThumb, stockOf, unitPrice } from "../data/catalog";
import { contentId, trackTikTok } from "../tiktok";
import { isArabic, t, tx } from "../i18n";
import { SearchSelect } from "../components/checkout/SearchSelect";
import { US_STATES } from "../data/states";
import { SAUDI_REGIONS, citiesForRegion, isSaudiCityInRegion, isSaudiMobile, regionForCity } from "../data/saudiAddress";

// The customer's details, kept in this browser only, so a second try (say after a payment
// that didn't go through) opens with the form already filled.
const SAVED_KEY = "nx-checkout-details-v1";
const SAVED_FIELDS = ["fullName", "phone", "region", "city", "district", "addressLine"];

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function saudiRegionOf(saved) {
  return saved.region || regionForCity(saved.city);
}

function writeSaved(values) {
  try {
    const kept = {};
    SAVED_FIELDS.forEach((key) => {
      if (values[key]) {
        kept[key] = String(values[key]).slice(0, 200);
      }
    });
    localStorage.setItem(SAVED_KEY, JSON.stringify(kept));
  } catch {
    // Storage blocked: the form still works, it just won't be filled next time.
  }
}
import { arrivalLine } from "../data/delivery";
import { TrustBar } from "../components/store/TrustBar";

export function CheckoutPage() {
  const { cart, currency, setCurrency, session, variants, shipping, amountDue, itemsTotal, bundleOff, itemCount, refreshCatalog, addToBag } = useStore();
  const stockRef = useRef({ cart, variants });
  stockRef.current = { cart, variants };
  // Arabic store: cash on delivery is picked first; that is how most customers finish.
  const [payMethod, setPayMethod] = useState(isArabic ? "cod" : "card");
  const checkoutShipping = isArabic ? checkoutShippingCost(itemCount, currency, payMethod) : shipping;
  const payFee = isArabic && payMethod === "card" ? ARABIC_TUWAIQ_FEE_SAR : 0;
  const checkoutTotal = isArabic ? Math.max(0, itemsTotal - bundleOff + checkoutShipping) + payFee : amountDue;
  const [country, setCountry] = useState(isArabic ? "Saudi Arabia" : currency === "GBP" ? "United Kingdom" : "United States");
  const [saved] = useState(() => (isArabic ? readSaved() : {}));
  const [saudiRegion, setSaudiRegion] = useState(() => {
    const region = saved.region || regionForCity(saved.city);
    return SAUDI_REGIONS.some((item) => item.name === region) ? region : "";
  });
  const [saudiCity, setSaudiCity] = useState(() =>
    saved.city && isSaudiCityInRegion(saudiRegionOf(saved), saved.city) ? saved.city : ""
  );
  const saudiCities = citiesForRegion(saudiRegion);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [pickExtra, setPickExtra] = useState(false);
  const checkoutTracked = useRef(false);

  useEffect(() => {
    refreshCatalog().then((live) => {
      if (live?.variants) {
        stockRef.current = {
          cart: live.cart?.length ? live.cart : stockRef.current.cart,
          variants: live.variants,
        };
      }
    });
  }, [refreshCatalog]);

  useEffect(() => {
    if (checkoutTracked.current || cart.length === 0) {
      return;
    }

    checkoutTracked.current = true;
    trackTikTok("InitiateCheckout", {
      currency,
      value: checkoutTotal,
      phone: String(document.getElementById("checkout-form")?.phone?.value || ""),
      contents: cart.map((line) => {
        const variant = findVariant(variants, line.color, line.capacity);
        return {
          id: contentId(line.color, line.capacity),
          name: `${line.name || PRODUCT_NAME} ${line.color} ${line.capacity}`,
          quantity: line.quantity,
          price: unitPrice(variant, currency),
        };
      }),
    });
  }, [amountDue, cart, currency, variants]);

  if (cart.length === 0) {
    return <Navigate to="/product" replace />;
  }

  function readForm() {
    const form = document.getElementById("checkout-form");
    const data = new FormData(form);
    const selectedCountry = String(data.get("country") || country);

    return {
      fullName: String(data.get("fullName") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      confirmPhone: String(data.get("confirmPhone") || "").trim(),
      region: String(data.get("region") || saudiRegion || "").trim(),
      district: String(data.get("district") || "").trim(),
      addressLine: String(data.get("addressLine") || "").trim(),
      city: String(data.get("city") || saudiCity || "").trim(),
      postalCode: String(data.get("postalCode") || "").trim(),
      country: isArabic ? "Saudi Arabia" : selectedCountry,
      currency: isArabic ? "SAR" : selectedCountry === "United Kingdom" ? "GBP" : "USD",
      items: cart.map((line) => ({
        variantID: findVariant(variants, line.color, line.capacity)?.variantID || line.variantId,
        quantity: line.quantity,
      })),
    };
  }

  function clearField(name) {
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }

      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function showFieldErrors(errors) {
    const first = Object.keys(errors)[0];
    setFieldErrors(errors);
    setError(first ? t("Complete the missing fields.") : "");

    if (first) {
      window.setTimeout(() => focusCheckoutField(first), 40);
    }
  }

  async function validate() {
    const live = await refreshCatalog();

    if (live?.variants) {
      stockRef.current = {
        cart: live.cart?.length ? live.cart : cart,
        variants: live.variants,
      };
    }

    const stockCart = stockRef.current.cart?.length ? stockRef.current.cart : cart;
    const stockVariants = stockRef.current.variants?.length ? stockRef.current.variants : variants;
    const order = readForm();
    const errors = {};

    if (isArabic) {
      if (!order.fullName) {
        errors.fullName = t("Enter your full name.");
      }

      if (!order.phone || !isSaudiMobile(order.phone)) {
        errors.phone = t("Enter a valid Saudi mobile number.");
      }

      if (!order.region) {
        errors.region = t("Select a region");
      }

      if (!order.city || !isSaudiCityInRegion(order.region, order.city)) {
        errors.city = t(order.region ? "Select a city" : "Choose a region first");
      }

      if (!order.district) {
        errors.district = t("Enter your district.");
      }

      if (!order.addressLine) {
        errors.addressLine = t("Enter your street and building.");
      }
    } else {
      if (!order.fullName) {
        errors.fullName = t("Enter your full name.");
      }

      if (!order.phone) {
        errors.phone = t("Enter the same phone number twice.");
      }

      if (!order.confirmPhone || order.phone !== order.confirmPhone) {
        errors.confirmPhone = t("Enter the same phone number twice.");
      }

      if (!order.city) {
        errors.city = t("Enter your city.");
      }

      if (order.country === "United States" && !order.region) {
        errors.region = t("Choose a state.");
      }

      if (!order.addressLine) {
        errors.addressLine = t("Enter your street and building.");
      }

      if (!order.postalCode) {
        errors.postalCode = t("Enter your postal code.");
      }
    }

    if (stockCart.some((line) => line.quantity > stockOf(stockVariants, line.color, line.capacity))) {
      setFieldErrors({});
      setError(t("That quantity is more than we have in stock."));
      return errorText();
    }

    if (!stockCart.length || stockCart.some((line) => !(findVariant(stockVariants, line.color, line.capacity)?.variantID || line.variantId))) {
      setFieldErrors({});
      setError(t("One of the items in your bag is not available."));
      return errorText();
    }

    if (Object.keys(errors).length) {
      showFieldErrors(errors);
      return errorText();
    }

    setFieldErrors({});
    setError("");
    return "";
  }

  function orderBody() {
    const order = readForm();
    const stockCart = stockRef.current.cart?.length ? stockRef.current.cart : cart;
    const stockVariants = stockRef.current.variants?.length ? stockRef.current.variants : variants;
    return {
      fullName: order.fullName,
      phone: order.phone,
      region: order.region,
      addressLine: isArabic && order.district ? `${order.district}، ${order.addressLine}` : order.addressLine,
      // Also sent alone: the shipping company needs the district apart from the street.
      district: isArabic ? order.district : undefined,
      city: order.city,
      postalCode: order.postalCode || (isArabic ? "00000" : order.postalCode),
      country: order.country,
      currency: order.currency,
      items: stockCart
        .map((line) => ({
          variantID: Number(findVariant(stockVariants, line.color, line.capacity)?.variantID || line.variantId || 0),
          quantity: line.quantity,
        }))
        .filter((item) => item.variantID > 0 && item.quantity > 0),
    };
  }

  function extraChoices() {
    return variants.map((variant) => {
      const used = cart
        .filter((line) => line.color === variant.color && line.capacity === variant.capacity)
        .reduce((sum, line) => sum + line.quantity, 0);
      return { ...variant, left: Math.max(0, stockOf() - used) };
    });
  }

  function addExtraItem(variant) {
    if (variant.left < 1) {
      return;
    }

    addToBag(variant.color, variant.capacity, 1, { quiet: true });
    setPickExtra(false);
  }

  function onCountry(next) {
    setCountry(next);
    setCurrency(next === "United Kingdom" ? "GBP" : "USD");
  }

  const postalLabel = t(country === "United Kingdom" ? "Postcode" : "ZIP code");

  return (
    <>
      <Link className="text-button" to="/product">
        {t("← Back to bag")}
      </Link>
      <h2 className="page-heading">{t("Checkout")}</h2>
      <p className="muted">
        {t(isArabic ? "Shipping details, then choose how to pay. No account needed." : "Shipping details, then pay with PayPal.")}
      </p>
      {isArabic ? (
        <p className="muted checkout-pay-hint">
          {tx(
            "Online payment: free delivery. Cash on delivery: 10 SAR delivery.",
            "الدفع الإلكتروني: توصيل مجاني. الدفع عند الاستلام: توصيل 10 ر.س."
          )}
        </p>
      ) : null}
      {isArabic ? (
        <p className="muted checkout-pay-hint">
          {tx("Verified Saudi store.", "متجر سعودي موثق.")}{" "}
          <Link to="/licenses">{tx("Licenses & verification", "التراخيص والتوثيق")}</Link>
        </p>
      ) : null}
      {isArabic ? <TrustBar compact /> : null}
      <div className="checkout-layout">
        <div className="checkout-summary">
          <div className="summary-head">{tx("Order summary", "ملخص الطلب")}</div>
          {cart.map((line) => {
            const variant = findVariant(variants, line.color, line.capacity);

            return (
              <div className="order-line" key={line.key}>
                <img className="order-thumb" src={productThumb(line.name || PRODUCT_NAME, line.color)} alt="" />
                <div className="grow">
                  <b>{t(line.name || PRODUCT_NAME)}</b>
                  <div className="order-meta">
                    <span>{t(line.color)}</span>
                    <span>{t(connectorLabel(line.capacity))}</span>
                    <span>
                      {tx("Qty", "الكمية")} {line.quantity}
                    </span>
                  </div>
                  <span className="limited-badge">{limitedCopy()}</span>
                </div>
                <b className="price-text">{formatMoney(unitPrice(variant, currency) * line.quantity, currency)}</b>
              </div>
            );
          })}
          <div className="summary-delivery">
            <b>{arrivalLine()}</b>
            <span>{tx("Delivery in 1–5 days", "التوصيل من يوم إلى 5 أيام")}</span>
          </div>
          <div className="summary-totals">
            <div className="total-row summary-row">
              <span>{tx("Subtotal", "المجموع")}</span>
              <b>{formatMoney(itemsTotal, currency)}</b>
            </div>
            {bundleOff ? (
              <div className="total-row summary-row">
                <span>{tx("Two-item discount", "خصم قطعتين")}</span>
                <b className="free-ship">− {formatMoney(bundleOff, currency)}</b>
              </div>
            ) : null}
            <div className="total-row summary-row">
              <span>{t("Shipping")}</span>
              <b className={checkoutShipping ? undefined : "free-ship"}>{checkoutShipping ? formatMoney(checkoutShipping, currency) : t("Free")}</b>
            </div>
            {payFee ? (
              <div className="total-row summary-row">
                <span>رسوم خدمة الدفع</span>
                <b>{formatMoney(payFee, currency)}</b>
              </div>
            ) : null}
            {isArabic ? (
              checkoutShipping ? (
                <p className="ship-unlocked">
                  {tx(
                    "Cash on delivery includes 10 SAR delivery. Switch to online payment for free delivery.",
                    "الدفع عند الاستلام يشمل توصيل 10 ر.س. اختر الدفع الإلكتروني ليصير التوصيل مجاني."
                  )}
                </p>
              ) : (
                <p className="ship-unlocked">{tx("Online payment includes free delivery.", "الدفع الإلكتروني يشمل توصيل مجاني.")}</p>
              )
            ) : checkoutShipping ? (
              <div className="ship-offer">
                <span className="ship-offer-badge">{tx("Save on shipping", "وفّر رسوم الشحن")}</span>
                <p>
                  {tx(
                    "Add one more item to your order and delivery becomes free.",
                    "أضف قطعة ثانية إلى طلبك ليصبح التوصيل مجانيًا."
                  )}
                </p>
                {pickExtra ? (
                  <div className="ship-pick">
                    <div className="ship-pick-head">
                      <b>{tx("Choose the extra item", "اختر القطعة الثانية")}</b>
                      <button type="button" className="text-button" onClick={() => setPickExtra(false)}>
                        {t("Close")}
                      </button>
                    </div>
                    {extraChoices().map((variant) => (
                      <button
                        key={`${variant.color}-${variant.capacity}`}
                        type="button"
                        className={variant.left ? "ship-pick-item" : "ship-pick-item sold"}
                        disabled={!variant.left}
                        onClick={() => addExtraItem(variant)}
                      >
                        <img src={productThumb(String(variant.capacity || "").includes("1500") ? MINI_PRODUCT_NAME : PRODUCT_NAME, variant.color)} alt="" />
                        <span>
                          <strong>
                            {t(variant.color)} · {t(connectorLabel(variant.capacity))}
                          </strong>
                          <small>
                            {limitedCopy()}
                          </small>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <button type="button" className="ship-offer-btn" onClick={() => setPickExtra(true)}>
                    {tx("Add another item", "إضافة قطعة أخرى")}
                  </button>
                )}
              </div>
            ) : (
              <p className="ship-unlocked">{t("Shipping is free on this order.")}</p>
            )}
            <div className="total-row total-due">
              <span>{t("Total")}</span>
              <span className="price-text">{formatMoney(checkoutTotal, currency)}</span>
            </div>
          </div>
        </div>
        <form
          id="checkout-form"
          onSubmit={(event) => event.preventDefault()}
          onInput={(event) => {
            if (event.target.name) {
              clearField(event.target.name);
            }
            if (isArabic) {
              writeSaved(readForm());
            }
          }}
        >
          {isArabic ? (
            <div className="checkout-fields">
              <Field id="fullName" label={t("Full name")} error={fieldErrors.fullName}>
                <input id="fullName" name="fullName" placeholder={t("Full name")} defaultValue={saved.fullName || session?.name || ""} autoComplete="name" aria-invalid={Boolean(fieldErrors.fullName)} />
              </Field>
              <Field id="phone" label={t("Phone number")} error={fieldErrors.phone}>
                <input
                  id="phone"
                  name="phone"
                  defaultValue={saved.phone || ""}
                  placeholder="05xxxxxxxx"
                  inputMode="tel"
                  autoComplete="tel"
                  aria-invalid={Boolean(fieldErrors.phone)}
                />
              </Field>
              <Field id="region" label={t("Region")} error={fieldErrors.region}>
                <SearchSelect
                  id="region"
                  name="region"
                  value={saudiRegion}
                  invalid={Boolean(fieldErrors.region)}
                  options={SAUDI_REGIONS.map((item) => item.name)}
                  placeholder={t("Select a region")}
                  searchPlaceholder={t("Search region")}
                  onChange={(next) => {
                    setSaudiRegion(next);
                    setSaudiCity("");
                    clearField("region");
                    clearField("city");
                    writeSaved({ ...readForm(), region: next, city: "" });
                  }}
                />
              </Field>
              <Field id="city" label={t("City")} error={fieldErrors.city}>
                <SearchSelect
                  id="city"
                  name="city"
                  value={saudiCity}
                  invalid={Boolean(fieldErrors.city)}
                  options={saudiCities}
                  disabled={!saudiRegion}
                  placeholder={saudiRegion ? t("Select a city") : t("Choose a region first")}
                  searchPlaceholder={t("Search city")}
                  onChange={(next) => {
                    setSaudiCity(next);
                    clearField("city");
                    writeSaved({ ...readForm(), region: saudiRegion, city: next });
                  }}
                />
              </Field>
              <Field id="district" label={t("District")} error={fieldErrors.district}>
                <input id="district" name="district" defaultValue={saved.district || ""} placeholder={t("District")} autoComplete="address-level3" aria-invalid={Boolean(fieldErrors.district)} />
              </Field>
              <Field id="addressLine" label={t("Full address")} error={fieldErrors.addressLine} wide>
                <input id="addressLine" name="addressLine" defaultValue={saved.addressLine || ""} placeholder={t("Street and building")} autoComplete="street-address" aria-invalid={Boolean(fieldErrors.addressLine)} />
              </Field>
            </div>
          ) : (
            <>
              <div className="form-grid">
                <Field id="fullName" label={t("Full name")} error={fieldErrors.fullName}>
                  <input id="fullName" name="fullName" placeholder={t("Full name")} defaultValue={session?.name || ""} aria-invalid={Boolean(fieldErrors.fullName)} />
                </Field>
                <Field id="phone" label={t("Phone number")} error={fieldErrors.phone}>
                  <input id="phone" name="phone" placeholder={t("Phone number")} aria-invalid={Boolean(fieldErrors.phone)} />
                </Field>
              </div>
              <div className="form-grid">
                <Field id="confirmPhone" label={t("Confirm phone number")} error={fieldErrors.confirmPhone}>
                  <input id="confirmPhone" name="confirmPhone" placeholder={t("Same number again")} aria-invalid={Boolean(fieldErrors.confirmPhone)} />
                </Field>
                <Field id="country" label={t("Country")}>
                  <select id="country" name="country" value={country} onChange={(event) => onCountry(event.target.value)}>
                    <option value="United States">{t("United States")}</option>
                    <option value="United Kingdom">{t("United Kingdom")}</option>
                  </select>
                </Field>
              </div>
            </>
          )}
          {isArabic ? null : (
            <>
              <div className="form-grid">
                <Field id="city" label={t("City")} error={fieldErrors.city}>
                  <input id="city" name="city" placeholder={t("City")} aria-invalid={Boolean(fieldErrors.city)} />
                </Field>
                {country === "United States" ? (
                  <Field id="region" label={t("State")} error={fieldErrors.region}>
                    <select id="region" name="region" defaultValue="" aria-invalid={Boolean(fieldErrors.region)}>
                      <option value="">{t("Select a state")}</option>
                      {US_STATES.map((state) => (
                        <option key={state}>{state}</option>
                      ))}
                    </select>
                  </Field>
                ) : null}
              </div>
              <Field id="addressLine" label={t("Address")} error={fieldErrors.addressLine}>
                <input id="addressLine" name="addressLine" placeholder={t("Street address")} aria-invalid={Boolean(fieldErrors.addressLine)} />
              </Field>
              <Field id="postalCode" label={postalLabel} error={fieldErrors.postalCode}>
                <input id="postalCode" name="postalCode" placeholder={postalLabel} aria-invalid={Boolean(fieldErrors.postalCode)} />
              </Field>
            </>
          )}
          <p id="checkout-error" className="form-error">
            {error}
          </p>
          {isArabic ? (
            <TamPaySlot orderBody={orderBody} validate={validate} payMethod={payMethod} onPayMethod={setPayMethod} />
          ) : (
            <PayPalSlot orderBody={orderBody} validate={validate} />
          )}
          <p className="small checkout-legal" style={{ textAlign: "center" }}>
            {tx(
              `One item ships for ${formatMoney(currency === "GBP" ? 5.5 : 7, currency)}. Two or more ship free.`,
              payMethod === "cod"
                ? "الدفع عند الاستلام: توصيل 10 ر.س لجميع مناطق السعودية."
                : `الدفع الإلكتروني: توصيل مجاني لجميع مناطق السعودية، ورسوم خدمة ${ARABIC_TUWAIQ_FEE_SAR} ر.س.`
            )}
          </p>
          <p className="small checkout-legal">
            {tx("By placing an order you agree to the ", "بإنشاء الطلب توافق على ")}
            <Link to="/terms">{tx("terms", "الشروط والأحكام")}</Link>
            {tx(" and ", " و")}
            <Link to="/returns-policy">{tx("returns policy", "سياسة الاسترجاع")}</Link>
            {tx(".", ".")}
          </p>
        </form>
      </div>
    </>
  );
}

function Field({ id, label, error, wide, children }) {
  return (
    <div className={`${error ? "stack-field is-invalid" : "stack-field"}${wide ? " field-wide" : ""}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-hint" id={`${id}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function focusCheckoutField(id) {
  const root = document.getElementById(id)?.closest(".stack-field") || document.getElementById(id);
  root?.scrollIntoView({ behavior: "smooth", block: "center" });
  const target = root?.querySelector("button.search-select-btn, input:not([type=hidden]), select, textarea");
  target?.focus({ preventScroll: true });

  if (target?.classList.contains("search-select-btn") && target.getAttribute("aria-expanded") !== "true") {
    target.click();
  }
}

function errorText() {
  return "invalid";
}
