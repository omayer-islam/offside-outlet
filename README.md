# Offside Outlet — E-commerce Website

E-commerce website for **Offside Outlet**, a jersey shop in Bangladesh.
Vanilla HTML/CSS/JS with a Supabase backend — no build step.

**Live site: https://offside-outlet.vercel.app**
**বাংলা guide: [GUIDE-BANGLA.md](GUIDE-BANGLA.md)**

## Features
- 45 real products — Retro/Classic, Club, National Team, jersey+shorts Sets, Jackets
- Player Edition ৳1,050/1,200 · Fan Edition ৳850 · England 1998 Umbro ৳1,150/1,300
- Edition + sleeve + size (S–XL) selection with live price, size chart, optional custom name/number
- Search, category filters, club/national-team menu that updates automatically from the catalog
- Cart and checkout with inside/outside Dhaka delivery, Cash on Delivery, bKash and Nagad
- Orders confirm directly on site and are saved to Supabase (admin Orders tab)
- Admin panel (`admin.html`): orders, full product edit (name, photo upload, category,
  prices, stock, In Stock / Stock Out badges, hide/show, add/delete), announcement bar,
  settings — admin saves go live on the storefront immediately
- SEO: meta/OG tags, JSON-LD Store schema, robots.txt, sitemap.xml

## Tech
- HTML, CSS, JavaScript (no framework, no build step)
- Supabase (Postgres database, Auth, Storage) — schema in `supabase/schema.sql`
- Deployed on Vercel

## Configure
- `config.js` — WhatsApp, bKash, delivery charges, Supabase URL/publishable key
- `catalog.js` — fallback product catalog used when Supabase is not configured

## Author
**Omayer Islam** — CSE undergraduate, United International University (UIU), Dhaka.
[LinkedIn](https://www.linkedin.com/in/omayer-islam) · [GitHub](https://github.com/omayer-islam)
