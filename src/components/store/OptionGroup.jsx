import { COLOR_SWATCH, connectorLabel } from "../../data/catalog";
import { t } from "../../i18n";

export function OptionGroup({ label, value, options, onChange, isSoldOut, badgeFor }) {
  return (
    <div>
      <div className="field-label">
        {t(label)}: <span style={{ fontWeight: 500 }}>{t(connectorLabel(value))}</span>
      </div>
      <div className="choices">
        {options.map((option) => {
          const soldOut = isSoldOut?.(option);
          const badge = soldOut ? null : badgeFor?.(option);
          const copy = t(connectorLabel(option));

          return (
            <button
              key={option}
              type="button"
              className={option === value ? "choice on" : "choice"}
              onClick={() => onChange(option)}
            >
              {label === "Color" ? (
                <span className="swatch" style={{ background: COLOR_SWATCH[option] || "#999" }} />
              ) : null}
              <span className="choice-copy">
                {copy}
                {soldOut ? <span className="sold-tag">{t("Sold out")}</span> : null}
                {badge ? <span style={{ fontSize: 11, fontWeight: 700, color: "var(--accent)" }}>{badge}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
