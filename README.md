# TinyVolt — Storefront (React)

The customer-facing storefront and admin dashboard of **TinyVolt**, a live e-commerce store that sells a keychain power bank in Saudi Arabia.

**Live:** https://nexuvosaudi.shop
**Backend (ASP.NET Core API):** [tinyvolt-api](https://github.com/hatem-hamdan/tinyvolt-api)

<p align="center"><img src="docs/screens.png" alt="TinyVolt storefront on a phone: home page and product page" width="640"></p>

## What it does

- Arabic right-to-left storefront (with an English version), built mobile-first.
- Product page with colour and capacity options, a two-piece offer and live stock.
- Cart and checkout with Saudi region and city validation; customer details are remembered for next time.
- Online payment through **Tuwaiq Pay** (mada, Apple Pay, cards).
- Sign in with email or **Google**.
- Admin dashboard: orders, stock, shipping labels (Mapit / Aramex), visitors and activity.
- Snapchat pixel events, de-duplicated with the server-side events sent by the API.

## Tech

React 18 · Vite · React Router · Axios · deployed on **Vercel**.

## How it fits together

```
Customer's phone
      │
      ▼
React storefront (Vercel)  ──►  ASP.NET Core API (Render)  ──►  SQL Server
                                      │
                                      ├── Tuwaiq Pay   (payments, webhook)
                                      ├── Mapit/Aramex (shipping, webhook)
                                      └── Snapchat Conversions API
```

The storefront never trusts itself with prices, payment status or secrets: the API recalculates every total from the database, confirms payments from the payment provider's webhook, and keeps all keys in server environment variables.

## Run locally

```bash
npm install
npm run dev
```

Set `VITE_API_BASE` to the API's URL (for example `http://localhost:5000`).
