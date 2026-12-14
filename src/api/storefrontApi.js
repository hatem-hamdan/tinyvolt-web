import { api } from "./client";

export function getStorefront() {
  return api.get("/api/storefront");
}

export function setStorefront(mode) {
  return api.post("/api/storefront", { mode });
}
