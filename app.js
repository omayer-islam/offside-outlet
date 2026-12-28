/* Offside Outlet storefront — vanilla JS, no build step.
   Orders confirm directly on the site: saved to Supabase (admin Orders tab)
   + emailed to the owner. WhatsApp is only for price inquiries. */
(function () {
  "use strict";
  var CFG = window.OO_CONFIG || {};
  var products = (window.OO_CATALOG || []).slice();
  var settings = {
    whatsapp: CFG.whatsapp || "01868368665",
    bkash: CFG.bkash || "01868368665",
    deliveryInside: CFG.deliveryInsideDhaka != null ? CFG.deliveryInsideDhaka : 70,
    deliveryOutside: CFG.deliveryOutsideDhaka != null ? CFG.deliveryOutsideDhaka : 130,
    facebookUrl: CFG.facebookUrl || ""
  };
  var CATEGORIES = ["Retro/Classic", "Club", "National Team", "Set", "Jacket"];
  var CAT_ICONS = { "Retro/Classic": "🏛️", "Club": "⚽", "National Team": "🌍", "Set": "👕🩳", "Jacket": "🧥" };
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem("oo_cart") || "[]"); } catch (e) { cart = []; }
  var current = null; // product modal state
  var editionFilter = ""; // "", player, fan, custom
  var categoryFilter = "";

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function taka(n) { return "৳" + Number(n).toLocaleString("en-IN"); }
  function waNumber() { var n = String(settings.whatsapp).replace(/\D/g, ""); if (n.indexOf("880") !== 0) n = "880" + n.replace(/^0/, ""); return n; }
  function waLink(text) { return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(text); }
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.hidden = false; setTimeout(function () { t.hidden = true; }, 2600); }

  function priceFor(p, edition, sleeve) {
    if (!p.prices) return 0;
    var key = (edition === "fan" ? "fan" : "player") + (sleeve === "full" ? "Full" : "Half");
    return Number(p.prices[key] || 0);
  }
  function minPrice(p) {
    var vals = ["playerHalf", "playerFull", "fanHalf", "fanFull"].map(function (k) { return Number((p.prices || {})[k] || 0); }).filter(function (v) { return v > 0; });
    return vals.length ? Math.min.apply(null, vals) : 0;
  }
  function priceLabel(p) {
    var m = minPrice(p);
    if (!m) return "Price Coming Soon";
    if (p.kind === "jersey" && p.pricingRule !== "umbro") {
      return '<span class="price-lines">' +
        '<span' + (editionFilter === "player" ? ' class="price-active"' : "") + '>Player Edition <strong>' + taka(p.prices.playerHalf) + "</strong></span>" +
        '<span' + (editionFilter === "fan" ? ' class="price-active"' : "") + '>Fan Edition <strong>' + taka(p.prices.fanHalf) + "</strong></span>" +
        "</span>";
    }
    if (p.pricingRule === "umbro") {
      return '<span class="price-lines">' +
        "<span>Half Sleeve <strong>" + taka(p.prices.playerHalf) + "</strong></span>" +
        "<span>Full Sleeve <strong>" + taka(p.prices.playerFull) + "</strong></span>" +
        "</span>";
    }
    return taka(m);
  }
  function cardBadge(p) {
    if (editionFilter === "player") return "PLAYER";
    if (editionFilter === "fan") return "FAN";
    if (editionFilter === "custom") return "CUSTOM";
    return p.category.toUpperCase();
  }

  function cardHTML(p, idx) {
    var out = p.stock <= 0;
    return '<article class="card" style="animation-delay:' + Math.min((idx || 0) * 45, 540) + 'ms">' +
      '<div class="card-imgwrap"><img src="' + esc(p.images[0]) + '" alt="' + esc(p.name) + '" loading="lazy" data-open="' + p.id + '">' +
      '<span class="stock-badge ' + (out ? "stock-out" : "stock-in") + '">' + (out ? "Stock Out" : "In Stock") + "</span>" +
      "</div>" +
      '<div class="card-body">' +
      '<span class="card-badges"><span class="card-cat">' + esc(cardBadge(p)) + "</span>" +
      (p.bestSeller ? '<span class="best-badge">⭐ Best Seller</span>' : "") + "</span>" +
      '<span class="card-name" data-open="' + p.id + '">' + esc(p.name) + "</span>" +
      '<p class="card-desc">' + esc(p.category) + (p.description ? " — " + esc(p.description) : "") + "</p>" +
      '<span class="card-bottom"><span class="card-price">' + priceLabel(p) + "</span>" +
      '<button class="btn btn-select" data-open="' + p.id + '"' + (out ? " disabled" : "") + ">" +
      (out ? "Stock Out" : minPrice(p) ? "Order Now →" : "WhatsApp-এ দাম জেনে নাও") + "</button></span>" +
      "</div></article>";
  }

  function renderShop() {
    var q = $("searchInput").value.trim().toLowerCase();
    var list = products.filter(function (p) {
      if (p.active === false) return false;
      if (editionFilter && p.kind !== "jersey") return false;
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (q && (p.name + " " + p.category).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    list.sort(function (a, b) { return (b.featured - a.featured) || (b.bestSeller - a.bestSeller) || a.id - b.id; });
    $("shopGrid").innerHTML = list.map(function (p, i) { return cardHTML(p, i); }).join("");
    $("noResults").hidden = list.length > 0;
    $("resultCount").textContent = list.length + "টি পণ্য দেখানো হচ্ছে";
  }
  function renderPills() {
    var pills = [["", "All"], ["player", "Player Edition"], ["fan", "Fan Edition"], ["custom", "Customized"]];
    $("categoryPills").innerHTML = pills.map(function (c) {
      return '<button class="cat-pill' + (editionFilter === c[0] ? " active" : "") + '" data-pill="' + c[0] + '">' + c[1] + "</button>";
    }).join("");
  }
  function teamName(name) {
    return name.replace(/\s+(Home|Away|Third)\s+Jersey.*$/i, "").replace(/\s+Jersey.*$/i, "").trim();
  }
  function renderMenu() {
    function teams(cat) {
      var seen = {}, out = [];
      products.forEach(function (p) {
        if (p.active === false || p.category !== cat) return;
        var t = teamName(p.name);
        if (t && !seen[t]) { seen[t] = 1; out.push(t); }
      });
      return out.sort();
    }
    function fill(id, list) {
      var el = $(id);
      if (!el || !list.length) return;
      el.innerHTML = list.map(function (t) {
        return '<a href="#shop" data-menusearch="' + esc(t) + '">' + esc(t) + "</a>";
      }).join("");
    }
    fill("menuClubSub", teams("Club"));
    fill("menuNationalSub", teams("National Team"));
  }
  function renderAll() { renderMenu(); renderPills(); renderShop(); renderCart(); }

  /* ---------- Product modal ---------- */
  function openProduct(id) {
    var p = products.find(function (x) { return x.id === id; });
    if (!p) return;
    current = { p: p, edition: editionFilter === "fan" ? "fan" : "player", sleeve: p.sleeves[0], size: null, qty: 1, img: 0, customName: "", customNumber: "" };
    drawProduct();
    $("productModal").hidden = false;
    document.body.style.overflow = "hidden";
  }
  function drawProduct() {
    var p = current.p, priced = minPrice(p) > 0, isJersey = p.kind === "jersey";
    var price = priceFor(p, current.edition, current.sleeve);
    var editionBtns = isJersey && p.pricingRule !== "umbro"
      ? '<div class="opt-group"><span>Edition</span>' +
        '<button class="opt' + (current.edition === "player" ? " selected" : "") + '" data-edition="player">Player Edition (Authentic Thai Premium)</button>' +
        '<button class="opt' + (current.edition === "fan" ? " selected" : "") + '" data-edition="fan">Fan Edition (Authentic Thai)</button></div>'
      : (p.pricingRule === "umbro" ? '<p class="muted">England Umbro retro — special price</p>' : "");
    var sleeveBtns = p.sleeves.length > 1
      ? '<div class="opt-group"><span>Sleeve</span>' + p.sleeves.map(function (s) {
          return '<button class="opt' + (current.sleeve === s ? " selected" : "") + '" data-sleeve="' + s + '">' + (s === "full" ? "Full Sleeve" : "Half Sleeve") + "</button>";
        }).join("") + "</div>"
      : '<p class="muted">' + (p.sleeves[0] === "full" ? "Full Sleeve" : "Half Sleeve") + "</p>";
    var sizeBtns = '<div class="opt-group"><span>সাইজ বেছে নাও *</span>' + p.sizes.map(function (s) {
      return '<button class="opt' + (current.size === s ? " selected" : "") + '" data-size="' + s + '">' + s + "</button>";
    }).join("") + "</div>";
    var thumbs = p.images.length > 1 ? '<div class="pd-thumbs">' + p.images.map(function (src, i) {
      return '<img src="' + esc(src) + '" alt="" data-thumb="' + i + '" class="' + (i === current.img ? "active" : "") + '">';
    }).join("") + "</div>" : "";
    var customFields = isJersey && priced
      ? '<div class="opt-group"><span>নিজের নাম + নম্বর বসাতে চাও? (ঐচ্ছিক)</span>' +
        '<div class="custom-fields">' +
        '<label>Name on jersey<input id="customName" placeholder="e.g. OMAYER" maxlength="16" value="' + esc(current.customName) + '"></label>' +
        '<label>Number<input id="customNumber" placeholder="e.g. 18" maxlength="3" inputmode="numeric" value="' + esc(current.customNumber) + '"></label>' +
        "</div><p class='muted small'>নাম ও নম্বর বসানোর জন্য বাড়তি চার্জ প্রযোজ্য — পরিমাণটা নিশ্চিতকরণ কলে জানিয়ে দেওয়া হবে।</p></div>"
      : "";
    var actions = !priced
      ? '<a class="btn btn-green btn-block" target="_blank" rel="noopener" href="' + waLink("আসসালামু আলাইকুম! " + p.name + " — এটার দাম কত? Size: " + (current.size || "?")) + '">💬 WhatsApp-এ দাম জানো</a>'
      : p.stock <= 0
        ? '<button class="btn btn-block" disabled>Out of Stock</button>'
        : '<div class="opt-group"><span>Quantity</span><span class="qty"><button data-qty="-1" aria-label="Decrease">−</button><strong>' + current.qty + '</strong><button data-qty="1" aria-label="Increase">+</button></span></div>' +
          '<button class="btn btn-green btn-block btn-big" id="orderNowBtn">⚡ Order Now — ' + taka(price * current.qty) + "</button>" +
          '<button class="btn btn-block" id="addToCartBtn">🛍️ Add to Bag</button>';
    $("productDetail").innerHTML =
      '<div class="pd"><div class="pd-gallery"><img class="main" src="' + esc(p.images[current.img]) + '" alt="' + esc(p.name) + '">' + thumbs + "</div>" +
      "<div><span class=\"card-cat\">" + esc(p.category) + "</span><h3>" + esc(p.name) + "</h3>" +
      '<p class="muted">' + esc(p.description) + "</p>" +
      '<p class="pd-price">' + (priced ? taka(price) : "Price Coming Soon") + "</p>" +
      editionBtns + sleeveBtns + sizeBtns + customFields + actions +
      "</div></div>";
    var add = $("addToCartBtn");
    if (add) add.addEventListener("click", function () { addToCart(false); });
    var cn = $("customName"), cnum = $("customNumber");
    if (cn) cn.addEventListener("input", function () { current.customName = cn.value.trim().toUpperCase(); });
    if (cnum) cnum.addEventListener("input", function () { current.customNumber = cnum.value.replace(/\D/g, ""); cnum.value = current.customNumber; });
    var now = $("orderNowBtn");
    if (now) now.addEventListener("click", function () { addToCart(true); });
  }
  function customLabel(i) {
    return (i.customName || i.customNumber) ? ", Custom: " + (i.customName || "") + " " + (i.customNumber || "") : "";
  }
  function editionName(p, e) { return p.pricingRule === "umbro" ? "Umbro" : e === "fan" ? "Fan Edition" : "Player Edition"; }
  function addToCart(goCheckout) {
    if (!current.size) { toast("আগে সাইজ বেছে নাও 👕"); return; }
    var p = current.p, price = priceFor(p, current.edition, current.sleeve);
    var key = [p.id, current.edition, current.sleeve, current.size, current.customName, current.customNumber].join("|");
    var found = cart.find(function (i) { return i.key === key; });
    if (found) found.qty += current.qty;
    else cart.push({ key: key, id: p.id, name: p.name, image: p.images[0], edition: editionName(p, current.edition),
      sleeve: current.sleeve, size: current.size, qty: current.qty, price: price,
      customName: current.customName || "", customNumber: current.customNumber || "" });
    saveCart(); closeModals();
    if (goCheckout) { openCheckout(); }
    else { toast("Bag-এ যোগ হয়েছে ✅"); openCart(); }
  }

  /* ---------- Cart ---------- */
  function saveCart() { localStorage.setItem("oo_cart", JSON.stringify(cart)); renderCart(); }
  function cartSubtotal() { return cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }
  function renderCart() {
    var count = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    $("cartCount").textContent = count;
    $("cartEmpty").hidden = cart.length > 0;
    $("cartFooter").hidden = cart.length === 0;
    $("cartItems").innerHTML = cart.map(function (i, idx) {
      return '<div class="cart-item"><img src="' + esc(i.image) + '" alt=""><div class="grow"><strong>' + esc(i.name) + "</strong><br>" +
        '<span class="muted">' + esc(i.edition) + " · " + (i.sleeve === "full" ? "Full Sleeve" : "Half Sleeve") + " · Size " + esc(i.size) +
        (i.customName || i.customNumber ? " · Custom: " + esc(i.customName) + " " + esc(i.customNumber) : "") + "</span><br>" +
        '<span class="qty"><button data-cartqty="' + idx + '|-1">−</button><strong>' + i.qty + '</strong><button data-cartqty="' + idx + '|1">+</button></span> ' +
        "<strong>" + taka(i.price * i.qty) + '</strong></div><button class="remove" data-remove="' + idx + '">✕</button></div>';
    }).join("");
    $("cartSubtotal").textContent = taka(cartSubtotal());
  }
  function openCart() { $("cartDrawer").hidden = false; document.body.style.overflow = "hidden"; }
  function closeModals() {
    ["productModal", "cartDrawer", "checkoutModal"].forEach(function (id) { $(id).hidden = true; });
    document.body.style.overflow = "";
  }

  /* ---------- Checkout ---------- */
  function deliveryCharge(area) { return area === "outside" ? Number(settings.deliveryOutside) : Number(settings.deliveryInside); }
  function drawSummary() {
    var area = document.querySelector('input[name="area"]:checked').value;
    var sub = cartSubtotal(), del = deliveryCharge(area);
    $("orderSummary").innerHTML = "<table>" +
      cart.map(function (i) { return "<tr><td>" + esc(i.name) + " (" + esc(i.edition) + ", " + (i.sleeve === "full" ? "Full" : "Half") + ", " + esc(i.size) + esc(customLabel(i)) + ") × " + i.qty + "</td><td>" + taka(i.price * i.qty) + "</td></tr>"; }).join("") +
      "<tr><td>Subtotal</td><td>" + taka(sub) + "</td></tr>" +
      "<tr><td>Delivery (" + (area === "outside" ? "ঢাকার বাইরে" : "ঢাকার ভেতরে") + ")</td><td>" + taka(del) + "</td></tr>" +
      '<tr class="total"><td>Total</td><td>' + taka(sub + del) + "</td></tr></table>";
    return { subtotal: sub, delivery: del, total: sub + del, area: area };
  }
  function openCheckout() {
    if (!cart.length) return;
    $("cartDrawer").hidden = true;
    $("checkoutForm").hidden = false; $("orderDone").hidden = true;
    $("delInside").textContent = taka(settings.deliveryInside);
    $("delOutside").textContent = taka(settings.deliveryOutside);
    $("bkashNum").textContent = settings.bkash;
    drawSummary();
    $("checkoutModal").hidden = false;
  }
  function sendOrderEmail(order, msg) {
    // Best-effort email to the owner via FormSubmit (free, no backend).
    // The order itself is already saved in Supabase/admin either way.
    var email = CFG.email || "offsideoutlet26@gmail.com";
    var payload = {
      _subject: "🛍️ নতুন Order " + order.order_id + " — Offside Outlet (" + taka(order.total) + ")",
      _template: "table",
      "Order ID": order.order_id,
      "নাম": order.customer_name,
      "মোবাইল": order.phone,
      "ঠিকানা": order.address,
      "Delivery Area": order.area === "outside" ? "ঢাকার বাইরে" : "ঢাকার ভিতরে",
      "Payment": order.payment,
      "Items": order.items.map(function (i, n) {
        return (n + 1) + ". " + i.name + " (" + i.edition + ", " + (i.sleeve === "full" ? "Full Sleeve" : "Half Sleeve") + ", Size " + i.size + customLabel(i) + ") x " + i.qty + " = " + taka(i.price * i.qty);
      }).join(" | "),
      "Subtotal": taka(order.subtotal),
      "Delivery Charge": taka(order.delivery),
      "Total": taka(order.total),
      "Full Message": msg
    };
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
    return fetch("https://formsubmit.co/ajax/" + encodeURIComponent(email), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.ok;
    }).catch(function () {
      if (timer) clearTimeout(timer);
      return false;
    });
  }
  function submitOrder(ev) {
    ev.preventDefault();
    if (!cart.length) return;
    var f = ev.target, sums = drawSummary();
    var btn = $("orderSubmitBtn"), errBox = $("checkoutError");
    errBox.hidden = true;
    btn.disabled = true;
    btn.textContent = "অর্ডার নিশ্চিত হচ্ছে… ⏳";
    var orderId = "OO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    var order = {
      order_id: orderId, customer_name: f.name.value.trim(), phone: f.phone.value.trim(),
      address: f.address.value.trim() + (f.district && f.district.value.trim() ? ", " + f.district.value.trim() : "") + (f.note && f.note.value.trim() ? " (Note: " + f.note.value.trim() + ")" : ""), area: sums.area,
      payment: document.querySelector('input[name="payment"]:checked').value,
      items: cart.map(function (i) { return { id: i.id, name: i.name, edition: i.edition, sleeve: i.sleeve, size: i.size, qty: i.qty, price: i.price, customName: i.customName || "", customNumber: i.customNumber || "" }; }),
      subtotal: sums.subtotal, delivery: sums.delivery, total: sums.total, status: "pending"
    };
    var msg = "🛍️ নতুন Order — Offside Outlet\nOrder ID: " + orderId + "\n" +
      order.items.map(function (i, n) { return (n + 1) + ". " + i.name + " (" + i.edition + ", " + (i.sleeve === "full" ? "Full Sleeve" : "Half Sleeve") + ", Size " + i.size + customLabel(i) + ") × " + i.qty + " = " + taka(i.price * i.qty); }).join("\n") +
      "\nSubtotal: " + taka(sums.subtotal) + "\nDelivery (" + (sums.area === "outside" ? "ঢাকার বাইরে" : "ঢাকার ভিতরে") + "): " + taka(sums.delivery) +
      "\nTotal: " + taka(sums.total) + "\nPayment: " + order.payment + (order.payment === "bKash" ? " (" + settings.bkash + ")" : "") +
      "\nনাম: " + order.customer_name + "\nমোবাইল: " + order.phone + "\nঠিকানা: " + order.address;
    function finish() {
      cart = []; saveCart();
      $("checkoutForm").hidden = true; $("orderDone").hidden = false;
      $("doneOrderId").textContent = orderId;
      btn.disabled = false;
      btn.textContent = "Place Order 🔒";
    }
    function fail() {
      btn.disabled = false;
      btn.textContent = "Place Order 🔒";
      errBox.textContent = "দুঃখিত, অর্ডারটি পাঠানো যায়নি 😔 ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করো। সমস্যা থাকলে WhatsApp-এ জানাও: " + settings.whatsapp;
      errBox.hidden = false;
    }
    // 1) Save to Supabase (shows in admin Orders). 2) Email the owner.
    // Order is confirmed once it is saved; email is a notification copy.
    var savePromise = window.OO_SUPABASE
      ? window.OO_SUPABASE.from("orders").insert(order).then(function (r) { return !r.error; }).catch(function () { return false; })
      : Promise.resolve(false);
    savePromise.then(function (saved) {
      return sendOrderEmail(order, msg).then(function (emailed) {
        if (saved || emailed) finish();
        else fail();
      });
    });
  }

  /* ---------- Supabase (optional) ---------- */
  function initSupabase() {
    if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase) return;
    try {
      var sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
      window.OO_SUPABASE = sb;
      sb.from("products").select("*").order("id").then(function (r) {
        if (r.error || !r.data || !r.data.length) return; // fallback: embedded catalog
        products = r.data.map(function (row) {
          // Photo may be a Supabase Storage URL (admin upload) or a local
          // images/*.jpg path (seed) — both render as-is in <img src>.
          var imgs = [];
          [row.image].concat(row.images || []).forEach(function (src) {
            if (src && imgs.indexOf(src) === -1) imgs.push(src);
          });
          if (!imgs.length) imgs = ["images/logo.jpg"];
          return { id: row.id, slug: row.slug, name: row.name, category: row.category, kind: row.kind,
            pricingRule: row.pricing_rule,
            sleeves: row.sleeves && row.sleeves.length ? row.sleeves : ["half"],
            sizes: row.sizes && row.sizes.length ? row.sizes : ["S", "M", "L", "XL"],
            stock: row.stock,
            active: row.active, featured: row.featured, bestSeller: row.best_seller,
            description: row.description, images: imgs,
            prices: { playerHalf: row.price_player_half, playerFull: row.price_player_full, fanHalf: row.price_fan_half, fanFull: row.price_fan_full } };
        });
        renderAll();
      });
      sb.from("settings").select("*").eq("id", 1).single().then(function (r) {
        if (r.error || !r.data) return;
        settings.whatsapp = r.data.whatsapp || settings.whatsapp;
        settings.bkash = r.data.bkash || settings.bkash;
        settings.deliveryInside = r.data.delivery_inside;
        settings.deliveryOutside = r.data.delivery_outside;
        if (typeof r.data.announcement === "string") settings.announcement = r.data.announcement;
        applySettings();
      });
    } catch (e) { console.warn("Supabase init failed, using embedded catalog", e); }
  }
  function applySettings() {
    var bar = $("announceBar");
    if (bar) {
      var txt = String(settings.announcement || "").trim();
      bar.hidden = !txt;
      if (txt) { $("announceText").textContent = txt; $("announceText2").textContent = txt; }
    }
    var hello = waLink("আসসালামু আলাইকুম! Offside Outlet-এর একটা jersey-র দাম জানতে চাই।");
    $("floatWhats").href = hello; $("footWhats").href = hello;
    $("footWhats").textContent = "WhatsApp: " + settings.whatsapp;
    if (settings.facebookUrl) $("footFacebook").href = settings.facebookUrl;
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    var open = t.closest("[data-open]"); if (open) { openProduct(Number(open.dataset.open)); return; }
    var mtog = t.closest("[data-menutoggle]");
    if (mtog) {
      var sub = mtog.nextElementSibling;
      var willOpen = sub.hidden;
      document.querySelectorAll(".menu-sub").forEach(function (x) { x.hidden = true; });
      document.querySelectorAll("[data-menutoggle]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); x.classList.remove("open"); });
      sub.hidden = !willOpen;
      mtog.setAttribute("aria-expanded", String(willOpen));
      mtog.classList.toggle("open", willOpen);
      return;
    }
    if (t.closest("#mobileMenu a")) $("mobileMenu").hidden = true;
    var navf = t.closest("[data-navfilter]");
    if (navf) { editionFilter = navf.dataset.navfilter; renderPills(); renderShop(); $("mobileMenu").hidden = true; return; }
    var pill = t.closest("[data-pill]");
    if (pill) { editionFilter = pill.dataset.pill; categoryFilter = ""; $("searchInput").value = ""; renderPills(); renderShop(); return; }
    var mcat = t.closest("[data-menucat]");
    if (mcat) { categoryFilter = mcat.dataset.menucat; editionFilter = ""; $("searchInput").value = ""; renderPills(); renderShop(); return; }
    var msearch = t.closest("[data-menusearch]");
    if (msearch) { categoryFilter = ""; editionFilter = ""; $("searchInput").value = msearch.dataset.menusearch; renderPills(); renderShop(); return; }
    if (t.closest("[data-close]") || t.closest("[data-close-cart]")) { closeModals(); return; }
    if (t.id === "productModal" || t.id === "cartDrawer" || t.id === "checkoutModal") { closeModals(); return; }
    var ed = t.closest("[data-edition]"); if (ed) { current.edition = ed.dataset.edition; drawProduct(); return; }
    var sl = t.closest("[data-sleeve]"); if (sl) { current.sleeve = sl.dataset.sleeve; drawProduct(); return; }
    var sz = t.closest("[data-size]"); if (sz) { current.size = sz.dataset.size; drawProduct(); return; }
    var th = t.closest("[data-thumb]"); if (th) { current.img = Number(th.dataset.thumb); drawProduct(); return; }
    var q = t.closest("[data-qty]"); if (q) { current.qty = Math.max(1, current.qty + Number(q.dataset.qty)); drawProduct(); return; }
    var cq = t.closest("[data-cartqty]");
    if (cq) { var parts = cq.dataset.cartqty.split("|"); var i = Number(parts[0]);
      cart[i].qty += Number(parts[1]); if (cart[i].qty <= 0) cart.splice(i, 1); saveCart(); return; }
    var rm = t.closest("[data-remove]"); if (rm) { cart.splice(Number(rm.dataset.remove), 1); saveCart(); return; }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModals(); });
  $("cartBtn").addEventListener("click", openCart);
  $("menuBtn").addEventListener("click", function () {
    var m = $("mobileMenu");
    m.hidden = !m.hidden;
    $("menuBtn").setAttribute("aria-expanded", String(!m.hidden));
  });
  $("checkoutBtn").addEventListener("click", openCheckout);
  $("checkoutForm").addEventListener("submit", submitOrder);
  document.querySelectorAll('input[name="area"]').forEach(function (r) { r.addEventListener("change", drawSummary); });
  $("searchInput").addEventListener("input", renderShop);

  /* ---------- Init ---------- */
  $("year").textContent = new Date().getFullYear();
  if ("IntersectionObserver" in window) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); revealObs.unobserve(en.target); }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll(".reveal").forEach(function (el) { revealObs.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }
  applySettings();
  renderAll();
  initSupabase();
})();
