# Offside Outlet Website — Live করার Guide (বাংলা)

তোমার website তৈরি! এটা একটা standalone website — কোনো build/tool লাগবে না।
**পুরোপুরি ফ্রি** hosting-এ চলবে। নিচের step গুলো follow করলেই live।

---

## ১. সবচেয়ে সহজ: Netlify Drop দিয়ে live করো (৫ মিনিট, ফ্রি)

1. Computer-এ `Offside-Outlet-Website.zip` file-টা **unzip/extract** করো। ভিতরে `index.html`, `images` folder ইত্যাদি পাবে।
2. Browser-এ যাও: **app.netlify.com/drop**
3. Free account খোলো (Google দিয়ে sign up করা যায়)।
4. Unzip করা **folder-টা drag করে** ওই page-এ ছেড়ে দাও।
5. কয়েক সেকেন্ডে site live! একটা link পাবে, যেমন `random-name-123.netlify.app`
6. Link-এর নাম বদলাতে: Netlify Dashboard → তোমার site → **Site configuration → Change site name** → লেখো `offsideoutlet` (খালি থাকলে) → link হবে **offsideoutlet.netlify.app** 🎉
7. ওই link-টা Facebook page-এ, WhatsApp-এ, Instagram bio-তে দিয়ে দাও। Customer link-এ ঢুকে order confirm করলে order সরাসরি database-এ জমা হবে, admin panel-এর Orders tab-এ দেখা যাবে, আর তোমার email-এ (offsideoutlet26@gmail.com) notification যাবে। WhatsApp শুধু দাম জানার জন্য।

> ⚠️ পরে site-এ কিছু বদলালে (দাম, ছবি) আবার একইভাবে folder drag করে upload করতে হবে (Netlify-তে site-এর **Deploys** tab-এ drag করলে update হবে)।

### বিকল্প free hosting
- **Vercel:** vercel.com → free account → **Add New → Project** → folder upload/drag → Deploy. Link হবে `offside-outlet.vercel.app` টাইপের।
- **Cloudflare Pages:** dash.cloudflare.com → **Workers & Pages → Create → Pages → Upload assets** → folder drag → Deploy. Link হবে `offside-outlet.pages.dev` টাইপের।
- তিনটাই ফ্রি, তিনটাতেই একই folder চলবে। একটা বেছে নিলেই হবে।

---

## ২. Order কীভাবে আসবে? (কিছুই setup লাগবে না)

- Customer jersey বেছে size/edition/sleeve দিয়ে **Add to Cart → Checkout** করবে।
- নাম, মোবাইল, ঠিকানা, ঢাকার ভিতরে/বাইরে (delivery ৳70/৳130), Cash on Delivery বা bKash বেছে **Order Confirm** চাপলেই order সরাসরি confirm হয়ে database-এ জমা হবে আর তোমার email-এ notification যাবে। Customer-কে WhatsApp-এ কিছু পাঠাতে হবে না।
- **প্রথমবার email activation:** FormSubmit থেকে প্রথমে একটা activation email আসতে পারে — ওটার link-এ click করে activate করে নিলেই এরপর থেকে সব order email আসবে।
- তুমি কল করে confirm করে delivery পাঠিয়ে দিলেই হলো।

## ৩. দাম / stock বদলানো (Supabase ছাড়া)

- **WhatsApp, bKash, delivery charge:** `config.js` file-টা Notepad দিয়ে খুলে সংখ্যা বদলে save করো, আবার upload করো।
- **Product-এর দাম/stock:** `catalog.js` file-এ প্রতিটা product আছে। `prices`-এ দাম, `stock`-এ stock সংখ্যা (0 দিলে Out of Stock), `active: false` দিলে product লুকিয়ে যাবে।
  - Set আর Jacket-এর দাম এখন 0 = "Price Coming Soon" দেখাচ্ছে। দাম ঠিক হলে চারটা price ঘরেই সেই দাম বসিয়ে দাও।
- বদলানোর পর folder-টা আবার Netlify-তে drag করে upload (redeploy) করতে হবে।

---

## ৪. Admin Panel — নিজে নাম/ছবি/দাম বদলাও, সাথে সাথে live (Supabase ফ্রি)

Admin panel চালু থাকলে **নাম, ছবি, দাম, stock — সব নিজে বদলাতে পারবে, Save চাপলেই live site-এ update** হয়ে যাবে। File edit বা আবার upload (redeploy) লাগবে না।

### একবার setup (৫–১০ মিনিট)

1. **supabase.com**-এ free account খুলে **New project** বানাও (নাম: offside-outlet, একটা database password দাও, region: Singapore কাছাকাছি হবে)।
2. বাম পাশে **SQL Editor → New query** → এই project-এর `supabase/schema.sql` file-এর **সব code copy-paste** করে **Run** চাপো। এতে products/orders/settings table + ৪৫টা product + ছবি রাখার **product-images** storage bucket — সব তৈরি হয়ে যাবে।
3. **Authentication → Users → Add user** → নিজের email + password দিয়ে admin user বানাও (এটাই তোমার admin login — password কারো সাথে share করো না)।
4. **Project Settings → API** থেকে **Project URL** আর **anon public key** copy করো।
5. `config.js` file-এ বসাও:
   ```js
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJ...."
   ```
6. Folder আবার upload (redeploy) করো। **এই একবারই** redeploy লাগবে — এরপর সব বদল admin থেকেই live হবে।

### প্রতিদিনের ব্যবহার — `তোমার-site/admin.html`

Mobile/computer যেকোনো browser-এ **https://offside-outlet.vercel.app/admin.html** খুলে email/password দিয়ে login করো:

- **👕 Products tab — এখানেই সব কাজ:**
  - **নাম/ছবি/দাম বদলানো:** product-এর পাশে **✏️ Edit** চাপো → নাম লেখো, নতুন ছবি বেছে দাও (phone-এর gallery থেকেও হবে, ছবি auto ছোট হয়ে upload হবে), দাম/stock বদলাও → **💾 Save**। ব্যস — live site refresh করলেই নতুন নাম/ছবি/দাম দেখা যাবে।
  - **নতুন product:** উপরে **➕ নতুন Product যোগ করো** → ছবি, নাম, category (Retro/Classic, Club, National Team, Set, Jacket), দাম, stock দিয়ে Save।
  - **Delete:** product-এর পাশে **🗑️ Delete** → confirm করলেই live site থেকেও চলে যাবে (ফিরিয়ে আনা যাবে না, তাই সাবধানে)।
  - **লুকানো/দেখানো:** Edit-এ “Show on site” বন্ধ করলে product site-এ দেখাবে না, আবার চালু করলেই ফিরে আসবে। Stock **0** দিলে “Out of Stock” দেখাবে।
  - Set/Jacket-এর দাম বসাতে চারটা দামের ঘরেই একই দাম দাও। দাম 0 থাকলে “Price Coming Soon” দেখাবে।
  - উপরের search box-এ নাম লিখে product খুঁজে নিতে পারবে।
- **📦 Orders tab:** সব order list, status বদলানো (pending → confirmed → shipped → delivered)। সব customer order এখানে জমা হয়।
- **⚙️ Settings tab:** WhatsApp/bKash number, delivery charge — Save চাপলেই live।

> anon key public-ই থাকে, এটা site-এ রাখা নিরাপদ — database-এর security rule (RLS) দিয়ে শুধু order insert আর product পড়া যায়, admin login ছাড়া কিছু বদলানো যায় না।

---

## ৫. Google-এ search করলে যেন আসে

শুধু live করলেই Google-এ আসবে না — Google-কে জানাতে হবে:

1. Site live হওয়ার পর আসল link-টা নাও (যেমন `offsideoutlet.netlify.app`)।
2. `index.html`, `robots.txt`, `sitemap.xml` — এই তিন file-এ `YOUR-DOMAIN.example` লেখাটা বদলে নিজের আসল domain বসাও, আবার upload করো।
3. **Google Search Console** (search.google.com/search-console) → free account → **Add property → URL prefix** → তোমার site-এর link দাও → verify করো (HTML file/tag method)।
4. Search Console-এ **Sitemaps**-এ গিয়ে `sitemap.xml` submit করো। **URL Inspection**-এ homepage link দিয়ে **Request Indexing** চাপো।
5. Facebook page-এর About/Website ঘরে site-এর link বসাও, launch post-এ link দাও — Google এখান থেকেও site খুঁজে পায়।
6. ধৈর্য ধরো: Google-এ আসতে সাধারণত **কয়েক দিন থেকে কয়েক সপ্তাহ** লাগে। "Offside Outlet" নামে অন্য দোকানও আছে, তাই প্রথম দিকে Facebook/WhatsApp link থেকেই বেশি customer আসবে।

## ৬. পরে নিজের domain (optional, টাকা লাগবে)

- `offsideoutlet.com` / `.com.bd` টাইপের domain কিনলে (বছরে মোটামুটি ৳1,000–1,500) Netlify/Vercel/Cloudflare-এর **Domain settings** থেকে ফ্রিতেই connect করা যায়।
- নিজের domain থাকলে Google-এ নাম search করে পাওয়া সহজ হয়, দেখতেও professional লাগে।
- Domain connect করার পর উপরের ৫ নম্বর step-এর মতো file গুলোতে নতুন domain বসিয়ে Search Console-এ আবার submit করো।

---

## File গুলো কী কী

| File | কাজ |
|---|---|
| `index.html` | মূল website |
| `styles.css` / `app.js` | Design আর সব feature (cart, checkout, direct order confirm + email) |
| `catalog.js` | ৪৫টা product, দাম, stock |
| `config.js` | WhatsApp/bKash/delivery + Supabase key |
| `images/` | সব product ছবি + logo + cover |
| `admin.html` / `admin.js` | Owner admin panel (Supabase লাগবে) |
| `supabase/schema.sql` | Supabase database setup |
| `robots.txt` / `sitemap.xml` | Google-এর জন্য |

কোনো step-এ আটকে গেলে Muse-কে জিজ্ঞেস করো — screenshot দিলে বুঝিয়ে দেবে। ⚽
