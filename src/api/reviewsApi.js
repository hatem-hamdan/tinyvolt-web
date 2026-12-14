import { api } from "./client";

export function getReviews(storefront) {
  return api.get("/api/reviews", { params: { storefront } });
}

export function createReview(review) {
  return api.post("/api/reviews", review);
}
