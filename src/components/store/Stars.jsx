export function Stars({ value = 4.5, size = "md" }) {
  const rating = Math.max(0, Math.min(5, Number(value) || 0));

  return (
    <span className={`stars stars-${size}`} aria-label={`${rating}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(1, rating - (star - 1)));
        const kind = fill >= 0.75 ? "full" : fill >= 0.25 ? "half" : "empty";
        return (
          <span className={`star ${kind}`} key={star} aria-hidden="true">
            ★
          </span>
        );
      })}
    </span>
  );
}
