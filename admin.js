/* Offside Outlet admin — requires Supabase (see GUIDE-BANGLA.md).
   Owner can edit product name/photo/price/stock, add & delete products;
   every save writes to Supabase and is live on the storefront immediately.
   Photos upload to the public Storage bucket "product-images".
   Without Supabase keys in config.js it shows setup instructions. */
(function () {
  "use strict";
  var CFG = window.OO_CONFIG || {};
  var BUCKET = "product-images";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function taka(n) { return "৳" + Number(n).toLocaleString("en-IN"); }

  if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || !window.supabase) {
    $("notConfigured").hidden = false;
    return;
  }
  var sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

  function show(panel) {
    $("loginBox").hidden = panel !== "login";
    $("adminPanel").hidden = panel !== "admin";
  }
  var isRecovery = window.location.hash.indexOf("type=recovery") !== -1;
  sb.auth.getSession().then(function (r) {
    if (r.data.session) {
      $("adminEmail").textContent = r.data.session.user.email; show("admin"); loadAll();
      if (isRecovery) {
        document.querySelector('[data-tab="settings"]').click();
        $("passwordMsg").textContent = "Reset link থেকে এসেছো — এখানে নতুন password বসিয়ে \"Password Change করো\" চাপ দাও।";
        $("passwordForm").scrollIntoView();
      }
    } else show("login");
  });
  $("forgotBtn").addEventListener("click", function () {
    var email = document.querySelector('#loginForm input[name="email"]').value.trim();
    if (!email) { $("loginError").textContent = "আগে উপরে তোমার email-টা লিখো, তারপর reset link চাপ দাও।"; return; }
    sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/admin.html" }).then(function (r) {
      $("loginError").textContent = r.error ? "Link পাঠানো যায়নি: " + r.error.message
        : "Reset link পাঠানো হয়েছে " + email + "-এ — email খুলে link-এ click করো।";
    });
  });
  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    sb.auth.signInWithPassword({ email: f.email.value, password: f.password.value }).then(function (r) {
      if (r.error) { $("loginError").textContent = "Login হয়নি: " + r.error.message; return; }
      $("adminEmail").textContent = r.data.user.email; show("admin"); loadAll();
    });
  });
  $("logoutBtn").addEventListener("click", function () { sb.auth.signOut().then(function () { show("login"); }); });

  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("active"); });
      tab.classList.add("active");
      ["orders", "products", "settings"].forEach(function (name) {
        $("tab-" + name).hidden = name !== tab.dataset.tab;
      });
    });
  });

  /* ---------------- Orders ---------------- */
  var STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
  function loadOrders() {
    sb.from("orders").select("*").order("created_at", { ascending: false }).limit(200).then(function (r) {
      if (r.error) { $("ordersBody").innerHTML = '<tr><td colspan="6">' + esc(r.error.message) + "</td></tr>"; return; }
      $("ordersEmpty").hidden = r.data.length > 0;
      $("ordersBody").innerHTML = r.data.map(function (o) {
        var items = (o.items || []).map(function (i) {
          return esc(i.name) + " (" + esc(i.edition) + ", " + esc(i.sleeve) + ", " + esc(i.size) +
            ((i.customName || i.customNumber) ? ", Custom: " + esc(i.customName || "") + " " + esc(i.customNumber || "") : "") + ") ×" + i.qty;
        }).join("<br>");
        var opts = STATUSES.map(function (s) {
          return '<option value="' + s + '"' + (o.status === s ? " selected" : "") + ">" + s + "</option>";
        }).join("");
        return "<tr><td><strong>" + esc(o.order_id) + "</strong><br>" + new Date(o.created_at).toLocaleString() + "</td>" +
          "<td>" + esc(o.customer_name) + "<br>" + esc(o.phone) + "<br>" + esc(o.address) + " (" + esc(o.area) + ")</td>" +
          "<td>" + items + "</td><td>" + taka(o.total) + "<br><span class='muted'>delivery " + taka(o.delivery) + "</span></td>" +
          "<td>" + esc(o.payment) + '</td><td><select data-order-status="' + o.id + '">' + opts + "</select></td></tr>";
      }).join("");
    });
  }
  $("refreshOrders").addEventListener("click", loadOrders);
  document.addEventListener("change", function (e) {
    var sel = e.target.closest("[data-order-status]");
    if (!sel) return;
    sb.from("orders").update({ status: sel.value }).eq("id", sel.dataset.orderStatus).then(function (r) {
      if (r.error) alert("Status update হয়নি: " + r.error.message);
    });
  });

  /* ---------------- Products ---------------- */
  var allProducts = [];
  var editing = null;        // product row being edited, or null for new
  var pendingPhotoUrl = null; // uploaded photo URL waiting to be saved

  function productImage(p) {
    if (p.image) return p.image;
    if (p.images && p.images.length) return p.images[0];
    return "images/logo.jpg";
  }

  function loadProducts() {
    sb.from("products").select("*").order("id").then(function (r) {
      if (r.error) { $("productsMsg").textContent = "Product load হয়নি: " + r.error.message; return; }
      allProducts = r.data || [];
      renderProducts();
    });
  }
  function renderProducts() {
    var q = ($("productSearch").value || "").trim().toLowerCase();
    var list = allProducts.filter(function (p) {
      return !q || (p.name + " " + p.category).toLowerCase().indexOf(q) !== -1;
    });
    $("productsMsg").textContent = allProducts.length + "টি product আছে" +
      (q ? " — খোঁজে " + list.length + "টি মিলেছে" : "") + "। Edit চেপে নাম/ছবি/দাম বদলাও।";
    $("productsBody").innerHTML = list.map(function (p) {
      var price = Number(p.price_player_half || 0);
      return "<tr data-pid=\"" + p.id + '">' +
        '<td><img class="thumb" src="' + esc(productImage(p)) + '" alt=""></td>' +
        "<td><strong>" + esc(p.name) + "</strong><br><span class='muted'>" + esc(p.category) + "</span>" +
          (p.featured ? ' <span class="badge">Featured</span>' : "") +
          (p.best_seller ? ' <span class="badge">Best Seller</span>' : "") + "</td>" +
        "<td>" + (price ? taka(price) : "Price Coming Soon") + "</td>" +
        '<td><button type="button" class="btn btn-small stock-toggle ' + (p.stock > 0 ? "stock-in" : "stock-out") + '" data-stock-toggle="' + p.id + '" title="Click করে In Stock / Stock Out বদলাও">' + (p.stock > 0 ? "✅ In Stock (" + p.stock + ")" : "❌ Stock Out") + "</button></td>" +
        "<td>" + (p.active ? "✅ Live" : '<span class="hidden-badge">লুকানো</span>') + "</td>" +
        '<td class="prod-row-actions"><button class="btn btn-small" data-edit-product="' + p.id + '">✏️ Edit</button>' +
        '<button class="btn btn-small btn-danger" data-delete-product="' + p.id + '">🗑️ Delete</button></td></tr>';
    }).join("") || '<tr><td colspan="6">কোনো product মেলেনি।</td></tr>';
  }
  $("productSearch").addEventListener("input", renderProducts);
  $("refreshProducts").addEventListener("click", loadProducts);

  function slugify(name) {
    var s = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return s || "product";
  }
  function kindForCategory(cat) {
    return cat === "Set" ? "set" : cat === "Jacket" ? "jacket" : "jersey";
  }

  function openProductForm(p) {
    editing = p || null;
    pendingPhotoUrl = null;
    var f = $("productForm");
    f.reset();
    $("photoInput").value = "";
    $("productFormTitle").textContent = p ? "✏️ Edit: " + p.name : "➕ নতুন Product যোগ করো";
    f.id.value = p ? p.id : "";
    f.name.value = p ? p.name : "";
    f.category.value = p ? p.category : "Club";
    f.description.value = p ? (p.description || "") : "";
    f.price_player_half.value = p ? p.price_player_half : 1050;
    f.price_player_full.value = p ? p.price_player_full : 1200;
    f.price_fan_half.value = p ? p.price_fan_half : 850;
    f.price_fan_full.value = p ? p.price_fan_full : 1000;
    f.stock.value = p ? p.stock : 10;
    var sleeves = p && p.sleeves && p.sleeves.length ? p.sleeves : ["half"];
    f.sleeve_half.checked = sleeves.indexOf("half") !== -1;
    f.sleeve_full.checked = sleeves.indexOf("full") !== -1;
    f.active.checked = p ? !!p.active : true;
    f.featured.checked = p ? !!p.featured : false;
    f.best_seller.checked = p ? !!p.best_seller : false;
    f.in_stock.checked = p ? p.stock > 0 : true;
    $("photoPreview").src = p ? productImage(p) : "images/logo.jpg";
    $("photoStatus").textContent = p
      ? "নতুন ছবি বেছে দিলে Save-এর সময় আগের ছবি বদলে যাবে।"
      : "Product-এর ছবি বেছে দাও (না দিলে logo দেখাবে, পরে বদলানো যাবে)।";
    $("productFormMsg").textContent = "";
    f.hidden = false;
    f.scrollIntoView({ behavior: "smooth", block: "start" });
    f.name.focus();
  }
  function closeProductForm() {
    $("productForm").hidden = true;
    editing = null;
    pendingPhotoUrl = null;
  }
  $("addProductBtn").addEventListener("click", function () { openProductForm(null); });
  $("productCancelBtn").addEventListener("click", closeProductForm);

  document.addEventListener("click", function (e) {
    var ed = e.target.closest("[data-edit-product]");
    if (ed) {
      var p = allProducts.find(function (x) { return String(x.id) === ed.dataset.editProduct; });
      if (p) openProductForm(p);
      return;
    }
    var st = e.target.closest("[data-stock-toggle]");
    if (st) {
      var sp = allProducts.find(function (x) { return String(x.id) === st.dataset.stockToggle; });
      if (!sp) return;
      var newStock = sp.stock > 0 ? 0 : 10;
      st.disabled = true;
      sb.from("products").update({ stock: newStock }).eq("id", sp.id).then(function (r) {
        if (r.error) { st.disabled = false; alert("Stock বদলানো যায়নি: " + r.error.message); return; }
        sp.stock = newStock;
        renderProducts();
      });
      return;
    }
    var del = e.target.closest("[data-delete-product]");
    if (del) {
      var dp = allProducts.find(function (x) { return String(x.id) === del.dataset.deleteProduct; });
      if (!dp) return;
      if (!confirm("“" + dp.name + "” product-টা পুরোপুরি delete করে দেবে?\nLive site থেকেও চলে যাবে। ফিরিয়ে আনা যাবে না।")) return;
      del.disabled = true;
      sb.from("products").delete().eq("id", dp.id).then(function (r) {
        if (r.error) { del.disabled = false; alert("Delete হয়নি: " + r.error.message); return; }
        if (editing && editing.id === dp.id) closeProductForm();
        loadProducts();
      });
    }
  });

  /* ---- Photo: compress in browser (max 1000px JPEG), upload to Storage ---- */
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var max = 1000;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob); else reject(new Error("ছবি compress করা যায়নি"));
        }, "image/jpeg", 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("ছবিটা পড়া যায়নি")); };
      img.src = url;
    });
  }

  function uploadPhoto(file, nameForPath) {
    return compressImage(file).then(function (blob) {
      var path = slugify(nameForPath) + "-" + Date.now() + ".jpg";
      return sb.storage.from(BUCKET).upload(path, blob, {
        contentType: "image/jpeg", cacheControl: "31536000", upsert: false
      }).then(function (r) {
        if (r.error) throw r.error;
        var pub = sb.storage.from(BUCKET).getPublicUrl(path);
        return pub.data.publicUrl;
      });
    });
  }

  $("photoInput").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () { $("photoPreview").src = reader.result; };
    reader.readAsDataURL(file);
    $("photoStatus").textContent = "ছবি বাছাই হয়েছে — Save চাপলে upload হয়ে live হবে।";
  });

  $("productForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    var name = f.name.value.trim();
    if (!name) { $("productFormMsg").textContent = "নাম দিতেই হবে।"; return; }
    var sleeves = [];
    if (f.sleeve_half.checked) sleeves.push("half");
    if (f.sleeve_full.checked) sleeves.push("full");
    if (!sleeves.length) sleeves = ["half"];
    var cat = f.category.value;
    var row = {
      name: name,
      category: cat,
      kind: kindForCategory(cat),
      description: f.description.value.trim(),
      price_player_half: Number(f.price_player_half.value || 0),
      price_player_full: Number(f.price_player_full.value || 0),
      price_fan_half: Number(f.price_fan_half.value || 0),
      price_fan_full: Number(f.price_fan_full.value || 0),
      stock: f.in_stock.checked ? (Number(f.stock.value || 0) || 10) : 0,
      sleeves: sleeves,
      sizes: ["S", "M", "L", "XL"],
      active: f.active.checked,
      featured: f.featured.checked,
      best_seller: f.best_seller.checked
    };
    if (!editing) {
      row.slug = slugify(name) + "-" + Date.now().toString(36);
      row.pricing_rule = row.kind === "jersey" ? "standard" : "custom";
      row.images = [];
      row.image = null;
      // Explicit id works whether or not the table id is an identity column.
      row.id = allProducts.reduce(function (m, p) { return Math.max(m, Number(p.id) || 0); }, 0) + 1;
    }

    var saveBtn = $("productSaveBtn");
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving…";
    $("productFormMsg").textContent = "";

    var file = $("photoInput").files && $("photoInput").files[0];
    var photoStep = file
      ? uploadPhoto(file, name).then(function (publicUrl) {
          pendingPhotoUrl = publicUrl;
          row.image = publicUrl;
          var gallery = editing && editing.images ? editing.images.slice() : [];
          if (gallery.length) gallery[0] = publicUrl; else gallery = [publicUrl];
          row.images = gallery;
        })
      : Promise.resolve();

    photoStep.then(function () {
      var q = editing
        ? sb.from("products").update(row).eq("id", editing.id)
        : sb.from("products").insert(row);
      return q.then(function (r) { if (r.error) throw r.error; });
    }).then(function () {
      saveBtn.disabled = false;
      saveBtn.textContent = "💾 Save — Live করে দাও";
      closeProductForm();
      loadProducts();
      $("productsMsg").textContent = "✅ Saved! “" + name + "” live site-এ update হয়ে গেছে — site refresh করলেই দেখবে।";
    }).catch(function (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = "💾 Save — Live করে দাও";
      $("productFormMsg").textContent = "Save হয়নি: " + (err && err.message ? err.message : err) +
        " — ছবি upload-এ সমস্যা হলে Supabase-এ “" + BUCKET + "” bucket আছে কিনা দেখো (schema.sql আবার Run করলেই তৈরি হবে)।";
    });
  });

  /* ---------------- Settings ---------------- */
  function loadSettings() {
    sb.from("settings").select("*").eq("id", 1).single().then(function (r) {
      if (r.error || !r.data) return;
      var f = $("settingsForm");
      f.whatsapp.value = r.data.whatsapp; f.bkash.value = r.data.bkash;
      f.delivery_inside.value = r.data.delivery_inside; f.delivery_outside.value = r.data.delivery_outside;
      f.announcement.value = r.data.announcement || "";
    });
  }
  $("settingsForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    sb.from("settings").update({
      announcement: f.announcement.value.trim(),
      whatsapp: f.whatsapp.value.trim(), bkash: f.bkash.value.trim(),
      delivery_inside: Number(f.delivery_inside.value), delivery_outside: Number(f.delivery_outside.value)
    }).eq("id", 1).then(function (r) {
      $("settingsMsg").textContent = r.error ? "Save হয়নি: " + r.error.message : "Saved ✓ Live site-এ update হয়ে গেছে।";
    });
  });

  $("passwordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.newPassword.value !== f.confirmPassword.value) {
      $("passwordMsg").textContent = "দুইটা password মিলছে না, আবার লিখো।";
      return;
    }
    $("passwordMsg").textContent = "Change হচ্ছে…";
    sb.auth.updateUser({ password: f.newPassword.value }).then(function (r) {
      if (r.error) { $("passwordMsg").textContent = "Change হয়নি: " + r.error.message; return; }
      f.reset();
      $("passwordMsg").textContent = "Password change হয়ে গেছে ✓ পরের বার login-এ নতুন password ব্যবহার করো।";
    });
  });

  function loadAll() { loadOrders(); loadProducts(); loadSettings(); }
})();
