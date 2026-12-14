import { useEffect, useMemo, useState } from "react";
import { errorMessage } from "../../api/client";
import { createReview, getReviews } from "../../api/reviewsApi";
import { useStore } from "../../context/StoreContext";
import { connectorLabel } from "../../data/catalog";
import { MINI_REVIEW_TOTAL, REVIEW_START, REVIEW_STEP, REVIEW_TOTAL, buildMiniReviews, buildReviews } from "../../data/reviews";
import { t, tx } from "../../i18n";
import { Stars } from "./Stars";

export function ReviewList({ product = "main" }) {
  const { session, setAuthOpen } = useStore();
  const total = product === "mini" ? MINI_REVIEW_TOTAL : REVIEW_TOTAL;
  const reviews = useMemo(() => (product === "mini" ? buildMiniReviews() : buildReviews()), [product]);
  const [shown, setShown] = useState(REVIEW_START);
  const [customerReviews, setCustomerReviews] = useState([]);
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const visible = reviews.slice(0, shown);
  const already = customerReviews.some((review) => review.mine);

  useEffect(() => {
    let active = true;

    getReviews(product)
      .then((response) => {
        if (active && Array.isArray(response.data?.items)) {
          setCustomerReviews(response.data.items);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [product, session?.token]);

  function showMore() {
    setShown((current) => Math.min(total, current + REVIEW_STEP));
  }

  async function submit(event) {
    event.preventDefault();

    if (!session) {
      setAuthOpen(true);
      return;
    }

    if (busy) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await createReview({ storefront: product, stars, text: text.trim() });
      setCustomerReviews((current) => [{ ...result.data, mine: true }, ...current]);
      setText("");
      setNotice(t("Thanks, your review is in."));
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        setAuthOpen(true);
      } else {
        setError(t(errorMessage(requestError, "Could not save your review. Try again.")));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="reviews">
      <h2 className="section-title">{t("What customers say")}</h2>
      <p className="section-copy">{t("Notes from people who keep one on their keys.")}</p>
      <form className="review-form card" onSubmit={submit}>
        <div className="review-form-title">{t("Rate this product")}</div>
        <div className="star-picker" role="group" aria-label={t("Rate this product")}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              type="button"
              key={value}
              className={value <= stars ? "star-pick on" : "star-pick"}
              onClick={() => setStars(value)}
              aria-label={`${value}`}
            >
              ★
            </button>
          ))}
        </div>
        <textarea
          name="review"
          rows={3}
          maxLength={400}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("Write a short review")}
          disabled={Boolean(already)}
        />
        {notice ? <p className="muted">{notice}</p> : null}
        {error ? <p className="form-error">{error}</p> : null}
        {already ? (
          <p className="muted">{t("You already reviewed this.")}</p>
        ) : (
          <button type="submit" className="primary" disabled={busy}>
            {session ? t("Send review") : t("Sign in to leave a review")}
          </button>
        )}
      </form>
      <div className="reviews">
        {customerReviews.map((review) => (
          <article className="card review-card" key={`live-${review.reviewId}`}>
            <Stars value={review.stars} />
            <p>{review.text}</p>
            <div className="reviewer">
              <span className="avatar">{review.letter}</span>
              <small>{review.name}</small>
            </div>
          </article>
        ))}
        {visible.map((review) => (
          <article className="card review-card" key={`${review.name}-${review.text}`}>
            <Stars value={review.stars} />
            <p>{review.text}</p>
            <p className="review-tag">
              {t(review.color)} · {t(connectorLabel(review.capacity))}
            </p>
            <div className="reviewer">
              <span className="avatar">{review.letter}</span>
              <small>{review.name}</small>
            </div>
          </article>
        ))}
      </div>
      {shown < total ? (
        <button type="button" className="more-reviews" onClick={showMore} aria-label="Show 5 more reviews">
          ↓
        </button>
      ) : null}
      <p className="section-copy">
        {tx(`${shown} of ${total}`, `${shown} من ${total}`)}
      </p>
    </section>
  );
}
