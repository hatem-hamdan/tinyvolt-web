import { COLOR_SWATCH, connectorLabel } from "../../data/catalog";
import { t } from "../../i18n";

export function OptionGroup({ label, value, options, onChange, isSoldOut }) {
  return (
    <div>
      <div className="field-label">
        {t(label)}: <span style={{ fontWeight: 500 }}>{t(connectorLabel(value))}</span>
      </div>
      <div className="choices">
        {options.map((option) => {
          const soldOut = isSoldOut?.(option);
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
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
