import { useEffect, useState } from "react";
import { SHOTS, SIZE_VIDEO } from "../../data/catalog";
import { t } from "../../i18n";

export function ProductGallery({ images, showVideo = true }) {
  const shots = images?.length ? images : SHOTS;
  const [active, setActive] = useState(0);
  const current = shots[active] || shots[0];
  const others = shots.map((src, index) => ({ src, index })).filter((item) => item.index !== active);

  useEffect(() => {
    setActive(0);
  }, [shots[0]]);

  return (
    <div className="product-gallery">
      <div className="stage">
        <img src={current} alt="Keychain power bank" fetchPriority="high" decoding="async" />
      </div>
      <div className="thumbs">
        {others.map((item) => (
          <button
            type="button"
            key={`${item.src}-${item.index}`}
            onClick={() => setActive(item.index)}
            aria-label={`Photo ${item.index + 1}`}
          >
            <img src={item.src} alt="" loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      {showVideo ? (
        <div className="size-video">
          <video
            controls
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/media/size-compare.jpg"
            src={SIZE_VIDEO}
          />
          <p className="small">{t("2000 mAh and 4000 mAh, side by side. Sound is off until you tap the speaker.")}</p>
        </div>
      ) : null}
    </div>
  );
}
