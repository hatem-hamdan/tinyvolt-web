import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { OptionGroup } from "../components/store/OptionGroup";
import { ProductGallery } from "../components/store/ProductGallery";
import { QuantityPicker } from "../components/store/QuantityPicker";
import { SocialProof } from "../components/store/SocialProof";
import { SecondPieceOffer } from "../components/store/SecondPieceOffer";
import { PayBadges } from "../components/store/PayBadges";
import { useStore } from "../context/StoreContext";
import { findVariant, formatMoney, inStock, limitedCopy, miniGallery, stockOf, unitPrice } from "../data/catalog";
import { contentId, trackTikTok } from "../tiktok";
import { isArabic, t, tx } from "../i18n";

export function ProductPage() {
  const { slug } = useParams();
  const { mainProduct, miniProduct, storefront, storefrontReady, currency, addToBag, refreshCatalog } = useStore();
  const isMini = storefront === "mini";
  const selected = isMini ? miniProduct : mainProduct;
  const variants = selected?.variants || [];
  const colors = useMemo(() => unique(variants.map((variant) => variant.color)), [variants]);
  const capacities = useMemo(() => {
    const items = unique(variants.map((variant) => variant.capacity));
    return isMini ? items.sort((left, right) => left.localeCompare(right)) : items.sort().reverse();
  }, [isMini, variants]);
  const [color, setColor] = useState(colors[0] || "Black");
  const [capacity, setCapacity] = useState(capacities[0] || (isMini ? "1500 Lightning" : "4000 mAh"));
  const [quantity, setQuantity] = useState(1);
  const variant = findVariant(variants, color, capacity);
  const price = unitPrice(variant, currency);
  const stock = stockOf(variants, color, capacity);
  const available = stock > 0;
  const productName = selected?.name || "";
  const shippingLine =
    currency === "GBP"
      ? "One item ships for £5.50. Two or more ship free."
      : "One item ships for $7. Two or more ship free.";

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (colors.includes(color)) {
      return;
    }

    setColor(colors[0] || "Black");
  }, [color, colors]);

  useEffect(() => {
    if (capacities.includes(capacity)) {
      return;
    }

    setCapacity(capacities[0] || (isMini ? "1500 Lightning" : "4000 mAh"));
  }, [capacity, capacities, isMini]);

  useEffect(() => {
    if (!variant || price <= 0) {
      return;
    }

    trackTikTok("ViewContent", {
      currency,
      value: price,
      contents: [
        {
          id: contentId(color, capacity),
          name: `${productName} ${color} ${capacity}`,
          quantity: 1,
          price,
        },
      ],
    });
  }, [variant, price, currency, color, capacity, productName]);

  if (!storefrontReady) {
    return null;
  }

  if (slug === "mini" && storefront !== "mini") {
    return <Navigate to="/product" replace />;
  }

  if (isMini && slug === "mini") {
    return <Navigate to="/product" replace />;
  }

  return (
    <>
      <Link className="text-button" to="/">
        {t("← Back to store")}
      </Link>
      <div className="product-layout">
        <ProductGallery images={isMini ? miniGallery(color) : undefined} showVideo={!isMini} />
        <div className="product-copy">
          <h1 style={{ margin: 0, fontSize: 32 }}>{t(productName)}</h1>
          <SocialProof />
          <div className="price" style={{ margin: "8px 0" }}>
            {formatMoney(price, currency)}
          </div>
          <p className="stock limited">{limitedCopy()}</p>
          <p className="muted">
            {isMini
              ? tx(
                  selected?.description || "",
                  "لما الجوال يطفئ وأنت برا، هذا يتعلق في مفاتيحك ويرجّعه. كيبل مدمج، أسود أو زهري."
                )
              : tx(
                  selected?.description || "",
                  "باور بانك بحجم الجيب، فيه كيبل Lightning وكيبل USB-C مدمجين، وحلقة تعلقه فيها في مفاتيحك أو شنطتك، وكشاف LED."
                )}
          </p>
          <div className="spec-card">
            <ul className="product-facts">
              {isArabic && isMini ? (
                <>
                  <li>{t("1500mAh emergency charge that brings your phone back")}</li>
                  <li>{t("Built-in cable: Lightning or Type-C")}</li>
                  <li>{t("Clips to your keys so it is there when you need it")}</li>
                  <li>{t("We deliver to every region in Saudi Arabia")}</li>
                  <li>{tx("Free delivery across Saudi Arabia.", "توصيل مجاني لكل السعودية.")}</li>
                  <li>{tx("Covered against manufacturing defects.", "ضمان ضد عيوب التصنيع.")}</li>
                </>
              ) : isMini ? (
                <>
                  <li>{t("1500mAh · Lightning or Type-C")}</li>
                  <li>{t("Keyring loop for keys or a bag")}</li>
                  <li>{t("Ships to the United States and the United Kingdom")}</li>
                  <li>{t(shippingLine)}</li>
                </>
              ) : isArabic ? (
                <>
                  <li>{t("Two cables built in, Lightning and USB-C")}</li>
                  <li>{t("2000 or 4000 mAh, clips to your keys")}</li>
                  <li>{t("LED light for dark moments")}</li>
                  <li>{t("We deliver to every region in Saudi Arabia")}</li>
                  <li>{tx("Free delivery across Saudi Arabia.", "توصيل مجاني لكل السعودية.")}</li>
                  <li>{tx("2000mAh 79 SAR · 4000mAh 99 SAR. Two 4000mAh pieces for 149 SAR.", "2000mAh بـ 79 ريال · 4000mAh بـ 99 ريال · وقطعتين 4000mAh بـ 149 ريال")}</li>
                </>
              ) : (
                <>
                  <li>{t("Built-in Lightning and USB-C cables")}</li>
                  <li>{t("Keyring loop for keys or a bag")}</li>
                  <li>{t("LED flashlight")}</li>
                  <li>{t("Ships to the United States and the United Kingdom")}</li>
                  <li>{t(shippingLine)}</li>
                </>
              )}
            </ul>
          </div>
          <OptionGroup
            label="Color"
            value={color}
            options={colors}
            onChange={setColor}
            isSoldOut={(option) => !capacities.some((item) => inStock(variants, option, item))}
          />
          <OptionGroup
            label={isMini ? "Connector" : "Capacity"}
            value={capacity}
            options={capacities}
            onChange={setCapacity}
            isSoldOut={(option) => !inStock(variants, color, option)}
            badgeFor={(option) => (!isMini && option === "4000 mAh" ? "⭐ الأفضل قيمة" : null)}
          />
          <QuantityPicker quantity={quantity} onChange={setQuantity} disabled={!available} max={Math.max(stock, 1)} />
          <button
            type="button"
            className="primary full"
            disabled={!available}
            onClick={() => addToBag(color, capacity, quantity)}
          >
            {available
              ? `${tx("Add to bag", "أضف للسلة")} · ${formatMoney(price * quantity, currency)}`
              : t("Sold out")}
          </button>
          {isArabic && !isMini && available ? (
            <p className="order-here-note">اطلب من هنا مباشرة · الدفع عند الاستلام، ما تدفع شي الحين</p>
          ) : null}
          {isArabic && !isMini && available && quantity === 1 && String(capacity || "").includes("4000") ? (
            <SecondPieceOffer unit={price} currency={currency} label="القطعة الثانية بـ" />
          ) : null}
          {!isMini ? (
            <div className="trust-row">
              <span>🆓 {tx("Free delivery", "توصيل مجاني")}</span>
              <span>🚚 {tx("Shipped with Aramex", "شحن مع أرامكس")}</span>
              <span>↩️ {tx("7-day returns", "إرجاع خلال 7 أيام")}</span>
              <span>✅ {tx("Verified store", "متجر موثق")}</span>
            </div>
          ) : null}
          {isArabic && !isMini ? <PayBadges withCod title="طرق الدفع:" /> : null}
        </div>
      </div>
    </>
  );
}

function unique(values) {
  return [...new Set(values)];
}
