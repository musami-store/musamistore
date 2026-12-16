async function loadHeader() {
    const placeholder = document.getElementById("header-placeholder");
    if (!placeholder) return;

    try {
        const res = await fetch("header.html");
        const html = await res.text();

        placeholder.outerHTML = html;

        // 🔥 IMPORTANTE: inicializar cosas del header aquí
        initCartDropdown();
        renderCart();
        updateFavoritesCount();

    } catch (err) {
        console.error("Error cargando header:", err);
    }

    // MENU
    const menuToggle = document.querySelector(".menu-toggle");
    const mobileMenu = document.getElementById("mobile-menu");

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener("click", () => {
            mobileMenu.classList.toggle("open");
        });
    }

    // SCROLL HEADER (optimizado con rAF y passive: true)
    let lastScroll = 0;
    let ticking = false;
    const header = document.querySelector(".site-header");

    if (header) {
        window.addEventListener("scroll", () => {
            const currentScroll = window.pageYOffset;
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    if (currentScroll > lastScroll && currentScroll > 50) {
                        header.classList.add("hidden");
                    } else {
                        header.classList.remove("hidden");
                    }
                    lastScroll = currentScroll;
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });
    }

    document
    .getElementById("save-order-image")
    ?.addEventListener("click", generateOrderImage);

    const mobileCategories = document.querySelectorAll(".mobile-category");

    mobileCategories.forEach(cat => {
        cat.addEventListener("click", () => {
            const submenu = cat.nextElementSibling;
            if (!submenu) return;

            document.querySelectorAll(".mobile-submenu").forEach(sm => {
                if (sm !== submenu) sm.classList.remove("open");
            });

            submenu.classList.toggle("open");
        });
    });

    const messages = [
        "ENTREGAS PRESENCIALES EN VALDIVIA Y LOS LAGOS",
        "ENVÍOS A TODO CHILE CONTINENTAL",
        "PAGOS POR TRANSFERENCIA O EFECTIVO",
    ];

    const text = document.getElementById("banner-text");

    let index = 0;

    function changeBanner(){

        text.classList.remove("show");
        text.classList.add("slide-out");

        setTimeout(() => {

            index = (index + 1) % messages.length;

            text.textContent = messages[index];

            // Entra desde abajo
            text.classList.remove("slide-out");
            text.classList.add("slide-in");

            setTimeout(()=>{
                text.classList.remove("slide-in");
                text.classList.add("show");
            },50);

        },500);
    }

    text.classList.add("show");

    setInterval(changeBanner,4000);
}


/* =========================
   ESTADOS
   ========================= */
let CART = [];
let FAVORITES = [];

/* =========================
   LOCALSTORAGE
   ========================= */
function saveCart() { localStorage.setItem("cart", JSON.stringify(CART)); }
function loadCart() { 
    const saved = localStorage.getItem("cart"); 
    if (saved) CART = JSON.parse(saved);
    renderCart();
}

function saveFavorites() { localStorage.setItem("favorites", JSON.stringify(FAVORITES)); }
function loadFavorites() {
    const saved = localStorage.getItem("favorites");
    if (saved) FAVORITES = JSON.parse(saved);
    updateFavoritesCount();
}

/* =========================
   CARRITO
   ========================= */
function renderCart() {
    const dropdown = document.querySelector('.cart-dropdown');
    const count = document.querySelector('.cart-count');
    if (!dropdown || !count) return;

    dropdown.innerHTML = "";
    let total = 0, items = 0;

    CART.forEach((item, index) => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    items += item.qty;

    dropdown.innerHTML += `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.title}">
            <div class="cart-item-info">
                <strong>${item.title}</strong>
                ${item.variant ? `<small>${item.variant}</small>` : ""}
                <p class="cart-item-price">$${item.price.toLocaleString("es-CL")}</p>
                <div class="cart-item-controls">
                    <button data-action="minus" data-index="${index}">−</button>
                    <span>${item.qty}</span>
                    <button data-action="plus" data-index="${index}">+</button>
                </div>
            </div>
            <button class="cart-remove" data-index="${index}">✕</button>
        </div>
    `;
});

    dropdown.innerHTML += `
        <div class="cart-total">Total: $${total.toLocaleString("es-CL")}</div>
        <div class="cart-actions"><button>Ver carrito</button></div>
    `;

    count.textContent = items;

    // --- Aquí agregamos el listener al botón "Ver carrito" ---
    const verCarritoBtn = dropdown.querySelector(".cart-actions button");
    if (verCarritoBtn) {
        verCarritoBtn.addEventListener("click", () => {
            window.location.href = "cart.html";
        });
    }
}


function initCartDropdown() {
    const cartBtn = document.getElementById("cart-btn");
    const cartDropdown = document.querySelector(".cart-dropdown");
    if(!cartBtn || !cartDropdown) return;

    cartBtn.addEventListener("click", e => {
        e.preventDefault();
        cartDropdown.classList.toggle("open");
    });
}

function addToCart(productId, variantKey=null, qty=1){
    const product = PRODUCTS[productId];
    const data = variantKey ? product.variants[variantKey] : product;

    const existing = CART.find(item => item.id===productId && item.variant===variantKey);

    const currentQty = existing ? existing.qty : 0;
    const newQty = currentQty + qty;

    if (newQty > data.stock) {
        showToast(
"No hay suficiente stock",
"error"
);
        return;
    }

    if(existing) existing.qty = newQty;
    else CART.push({
        id:productId,
        variant:variantKey,
        qty,
        price:data.price,
        title:product.title,
        image:data.images[0]
    });

    showToast("Añadido al carrito");
    saveCart();
    renderCart();
}
function updateCartItem(index, delta){
    const item = CART[index];
    if (!item) return;

    const product = PRODUCTS[item.id];
    const data = item.variant 
        ? product.variants[item.variant] 
        : product;

    const newQty = item.qty + delta;

    // ❌ No permitir menos de 1
    if (newQty <= 0){
        removeCartItem(index);
        return;
    }

    // ❌ No permitir más que el stock
    if (newQty > data.stock){
        return; // o muestra mensaje si quieres
    }

    item.qty = newQty;

    saveCart();

    // 🔁 IMPORTANTE: refrescar TODO
    renderCart();
    renderCartPage?.();
}
function removeCartItem(index){
    CART.splice(index,1);
    saveCart();
    renderCart();
}


function renderCartList() {
    const listContainer = document.getElementById("cart-list");
    const summaryContainer = document.getElementById("cart-summary");
    if (!listContainer || !summaryContainer) return;

    listContainer.innerHTML = "";
    summaryContainer.innerHTML = "";

    let total = 0;

    CART.forEach((item, index) => {
        total += item.price * item.qty;

        const itemEl = document.createElement("div");
        itemEl.className = "cart-list-item";
        itemEl.innerHTML = `
            <img src="${item.image}" alt="">
            <div class="cart-info">
                <strong>${item.title}</strong>
                ${item.variant ? `<small>${item.variant}</small>` : ""}
                <div class="cart-controls">
                    <button data-action="minus" data-index="${index}">−</button>
                    <span>${item.qty}</span>
                    <button data-action="plus" data-index="${index}">+</button>
                </div>
                <div class="cart-price">$${(item.price * item.qty).toLocaleString("es-CL")}</div>
                <button class="cart-remove" data-index="${index}">✕</button>
            </div>
        `;
        listContainer.appendChild(itemEl);
    });

    summaryContainer.innerHTML = `
        <h2>Total: $${total.toLocaleString("es-CL")}</h2>
        <button id="checkout-btn">Finalizar Compra</button>
    `;
}
function renderCartPage() {
    const container = document.getElementById("cart-container");
    if (!container) return;

    container.innerHTML = "";

    let total = 0;

    CART.forEach((item, index) => {
        total += item.price * item.qty;

        const div = document.createElement("div");
        div.className = "cart-item-list"; // clase nueva para lista horizontal

        div.innerHTML = `
            <img src="${item.image}" alt="${item.title}">
            <div class="cart-info-controls-page">
                <strong>${item.title}</strong>
                ${item.variant ? `<small>${item.variant}</small>` : ""}
                <p class="cart-item-price-page">$${item.price.toLocaleString("es-CL")}</p>
                <div class="cart-item-controls-page">
                    <button data-action="minus" data-index="${index}">−</button>
                    <span>${item.qty}</span>
                    <button data-action="plus" data-index="${index}">+</button>
                    <button class="cart-remove" data-index="${index}">✕</button>
                </div>
            </div>
        `;

        container.appendChild(div);
    });

    // total al final
    const totalDiv = document.createElement("div");
    totalDiv.className = "cart-total";
    totalDiv.textContent = `Total: $${total.toLocaleString("es-CL")}`;
    container.appendChild(totalDiv);
}


/* =========================
   FAVORITOS
   ========================= */
function updateFavoritesCount() {
    const count = document.querySelector('.favorites-count');
    if(count) count.textContent = FAVORITES.length;

    document.querySelectorAll('.product-card').forEach(card => {
        const id = card.dataset.id;
        const icon = card.querySelector(".add-to-favorites i");
        if (!icon) return;

        icon.classList.toggle("active", FAVORITES.includes(id));
    });
}

function toggleFavorite(productId) {

const index = FAVORITES.indexOf(productId);

if(index >= 0){
    FAVORITES.splice(index,1);

    showToast(
      "♡ Quitado de favoritos"
    );

}else{
    FAVORITES.push(productId);

    showToast(
      "♥ Agregado a favoritos"
    );
}

saveFavorites();
updateFavoritesCount();

}

/* =========================
   PRODUCT CARD
   ========================= */
function formatAgotadoText(text, stock) {
    if (!text) return "";
    let clean = text.replace(/(\s*-\s*AGOTADO)+\s*$/i, "").trim();
    if (Number(stock) <= 0) {
        return `${clean} - AGOTADO`;
    }
    return clean;
}

function getSortedVariantEntries(product) {
    if (!product.variants) return [];
    return Object.entries(product.variants).sort(([k1, v1], [k2, v2]) => {
        const stock1 = (v1.stock !== undefined && v1.stock !== null) ? Number(v1.stock) : 1;
        const stock2 = (v2.stock !== undefined && v2.stock !== null) ? Number(v2.stock) : 1;
        const avail1 = stock1 > 0 ? 1 : 0;
        const avail2 = stock2 > 0 ? 1 : 0;
        return avail2 - avail1; // Disponibles (1) primero, agotadas (0) al final
    });
}

function sanitizeAllProductsAgotado() {
    for (let id in PRODUCTS) {
        const p = PRODUCTS[id];
        if (!p) continue;
        if (!p.variants) {
            p.title = formatAgotadoText(p.title, Number(p.stock));
        } else if (typeof p.variants === "object") {
            for (let vKey in p.variants) {
                if (p.variants[vKey]) {
                    const vStock = (p.variants[vKey].stock !== undefined && p.variants[vKey].stock !== null)
                        ? Number(p.variants[vKey].stock)
                        : 1;
                    p.variants[vKey].label = formatAgotadoText(p.variants[vKey].label, vStock);
                }
            }
        }
    }
}

function decodeProductOfferAndDesc(description, explicitOldPrice) {
    let text = typeof description === "string" ? description : "";
    let oldPrice = (explicitOldPrice !== undefined && explicitOldPrice !== null && Number(explicitOldPrice) > 0)
        ? Number(explicitOldPrice)
        : null;

    const match = text.match(/\s*\[\[OFERTA:(\d+(?:\.\d+)?)\]\]\s*$/i);
    if (match) {
        const parsed = Number(match[1]);
        if (!oldPrice && parsed > 0) oldPrice = parsed;
        text = text.replace(/\s*\[\[OFERTA:\d+(?:\.\d+)?\]\]\s*$/i, "").trim();
    }

    return { cleanDescription: text || null, oldPrice };
}

function getOfferDiscountPercent(price, oldPrice) {
    const p = Number(price);
    const op = Number(oldPrice);
    if (!op || isNaN(op) || isNaN(p) || op <= p || p < 0) return 0;
    return Math.round(((op - p) / op) * 100);
}

function buildOfferBadgeHtml(price, oldPrice) {
    const pct = getOfferDiscountPercent(price, oldPrice);
    if (pct <= 0) return "";
    return `<span class="offer-badge"><i class="fa-solid fa-tag"></i> OFERTA -${pct}%</span>`;
}

function buildPriceContentHtml(price, oldPrice) {
    const p = Number(price) || 0;
    const op = Number(oldPrice);
    if (op && !isNaN(op) && op > p) {
        return `<span class="price-old">$${op.toLocaleString("es-CL")}</span><span class="price-new">$${p.toLocaleString("es-CL")}</span>`;
    }
    return `$${p.toLocaleString("es-CL")}`;
}

function renderProductCard(card, product){
    const sortedVariants = product.variants ? getSortedVariantEntries(product) : [];
    let activeVariant = sortedVariants.length > 0 ? sortedVariants[0][0] : null;
    const data = activeVariant ? product.variants[activeVariant] : product;
    const hasOffer = getOfferDiscountPercent(data.price, data.old_price) > 0;

    card.innerHTML = `
        <div class="product-slider">
            ${buildOfferBadgeHtml(data.price, data.old_price)}
            <div class="slider-track">
                ${(data.images || []).map(img=>`<img src="${img}" loading="lazy" decoding="async">`).join("")}
            </div>
            <button class="slider-btn prev"><i class="fa-solid fa-chevron-left"></i></button>
            <button class="slider-btn next"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <h3 class="product-title">${product.title}</h3>

        ${product.brand ? `
        <p class="product-brand">
        ${product.brand}
        </p>
        ` : ""}
        ${product.variants ? `
            <select class="variant-selector">
                ${sortedVariants.map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("")}
            </select>` : ""}
        <p class="product-price ${hasOffer ? "has-offer" : ""}">${buildPriceContentHtml(data.price, data.old_price)}</p>
        <div class="product-actions">
            <div class="quantity-selector">
                <button class="qty-minus">-</button>
                <span class="qty-value">1</span>
                <button class="qty-plus">+</button>
            </div>
            <button class="add-to-cart"><i class="fa-solid fa-cart-plus"></i></button>
            <button class="add-to-favorites"><i class="fa-solid fa-heart ${FAVORITES.includes(card.dataset.id)?"active":""}"></i></button>
        </div>
    `;

    if(product.variants) initVariantSelector(card, product);
    initLightboxTrigger(card);

    // Inicializa botones de cantidad
    const qtyMinus = card.querySelector(".qty-minus");
    const qtyPlus = card.querySelector(".qty-plus");
    const qtyValue = card.querySelector(".qty-value");

    qtyMinus?.addEventListener("click", () => {
        let val = parseInt(qtyValue.textContent);
        if(val > 1) qtyValue.textContent = val - 1;
    });
    qtyPlus?.addEventListener("click", () => {
        let val = parseInt(qtyValue.textContent);
        qtyValue.textContent = val + 1;
    });

}

function initVariantSelector(card, product){
    const select = card.querySelector(".variant-selector");
    const priceEl = card.querySelector(".product-price");
    const slider = card.querySelector(".product-slider");
    const track = card.querySelector(".slider-track");

    if(!select) return;

    select.addEventListener("change", ()=>{
        const variant = product.variants[select.value];
        const hasOffer = getOfferDiscountPercent(variant.price, variant.old_price) > 0;
        priceEl.classList.toggle("has-offer", hasOffer);
        priceEl.innerHTML = buildPriceContentHtml(variant.price, variant.old_price);

        // Actualizar etiqueta OFERTA sobre la imagen según la variante elegida
        slider?.querySelector(".offer-badge")?.remove();
        if (hasOffer && slider) {
            slider.insertAdjacentHTML("afterbegin", buildOfferBadgeHtml(variant.price, variant.old_price));
        }

        track.innerHTML = (variant.images || []).map(img=>`<img src="${img}" loading="lazy" decoding="async">`).join("");
        track.style.transform="translateX(0)";
        initLightboxTrigger(card);
    });
}

/* =========================
   SLIDERS
   ========================= */
function initSliders(){
    document.querySelectorAll('.product-slider').forEach(slider=>{
        const track = slider.querySelector('.slider-track');
        const images = track.children;
        if(images.length <= 1){
            slider.querySelector('.next')?.style.setProperty(
                'display',
                'none'
            );

            slider.querySelector('.prev')?.style.setProperty(
                'display',
                'none'
            );

            return;
        }
        
        let index=0;

        const update = ()=> track.style.transform=`translateX(-${index*100}%)`;

        slider.querySelector('.next')?.addEventListener('click',()=>{index=(index+1)%images.length; update();});
        slider.querySelector('.prev')?.addEventListener('click',()=>{index=(index-1+images.length)%images.length; update();});

        let startX=0;
        slider.addEventListener('touchstart',e=>startX=e.touches[0].clientX);
        slider.addEventListener('touchend',e=>{
            const diff = startX-e.changedTouches[0].clientX;
            if(Math.abs(diff)>50){ index = diff>0?(index+1)%images.length:(index-1+images.length)%images.length; update(); }
        });
    });
}

/* =========================
   LIGHTBOX
   ========================= */
const lightbox = document.getElementById("lightbox");
const lightboxTrack = lightbox?.querySelector(".lightbox-track");
const lightboxTitle = lightbox?.querySelector(".lightbox-title");
const lightboxClose = lightbox?.querySelector("#lightbox-close");
let lbIndex=0, lbImages=[];

function initLightboxTrigger(card){
    card.querySelectorAll(".product-slider img").forEach(img=>{
        img.addEventListener("click", e=>{
            const id = card.dataset.id;
            const product = PRODUCTS[id];
            const variantSelect = card.querySelector(".variant-selector");
            const variant = variantSelect ? variantSelect.value : null;
            const data = variant ? product.variants[variant] : product;

            lbImages = data.images;
            lbIndex = Array.from(data.images).indexOf(e.target.getAttribute("src"));
            if(!lightboxTrack) return;
            lightboxTrack.innerHTML = lbImages.map(src=>`<img src="${src}">`).join("");
            lightboxTitle.textContent = product.title;

            // Inyectar descripción dinámicamente si existe
            let descEl = lightbox.querySelector(".lightbox-description");
            if (!descEl) {
                descEl = document.createElement("p");
                descEl.className = "lightbox-description";
                descEl.style.fontSize = "0.95rem";
                descEl.style.color = "#ffffff";
                descEl.style.fontStyle = "italic";
                descEl.style.marginTop = "10px";
                descEl.style.lineHeight = "1.4";
                descEl.style.fontFamily = "inherit";
                descEl.style.textAlign = "center";
                descEl.style.padding = "0 10px";
                lightboxTitle.parentNode.appendChild(descEl);
            }
            descEl.textContent = product.description || "";
            descEl.style.display = product.description ? "block" : "none";

            const lbPrev = lightbox.querySelector(".prev");
            const lbNext = lightbox.querySelector(".next");

            if(lbImages.length <=1){
                lbPrev.style.display="none";
                lbNext.style.display="none";
            }else{
                lbPrev.style.display="";
                lbNext.style.display="";
            }
            lightbox.classList.add("open");
        });
    });
}

lightbox?.querySelector(".next")?.addEventListener("click",()=>{lbIndex=(lbIndex+1)%lbImages.length; updateLightbox();});
lightbox?.querySelector(".prev")?.addEventListener("click",()=>{lbIndex=(lbIndex-1+lbImages.length)%lbImages.length; updateLightbox();});
lightboxClose?.addEventListener("click",()=>lightbox.classList.remove("open"));
lightbox?.addEventListener("click", e=>{if(e.target===lightbox) lightbox.classList.remove("open");});

function updateLightbox(){
    if(!lightboxTrack) return;
    const sliderWidth = lightbox.querySelector(".lightbox-slider").offsetWidth;
    lightboxTrack.style.transform=`translateX(-${lbIndex*sliderWidth}px)`;
}
lightboxTrack?.addEventListener("touchstart",e=>startX=e.touches[0].clientX);
lightboxTrack?.addEventListener("touchend",e=>{
    const diff = startX-e.changedTouches[0].clientX;
    if(Math.abs(diff)>50){ lbIndex=diff>0?(lbIndex+1)%lbImages.length:(lbIndex-1+lbImages.length)%lbImages.length; updateLightbox(); }
});

/* =========================
   INICIALIZACIÓN
   ========================= */
function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

async function initSupabase() {
    try {
        await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
        await loadScript("supabase-config.js");

        if (window.supabaseClient) {
            // Consulta con timeout de 6 segundos para no congelar la web si Supabase está pausado
            const queryPromise = window.supabaseClient.from("products").select("*");
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Supabase timeout")), 6000));
            const { data, error } = await Promise.race([queryPromise, timeoutPromise]);
            if (error) throw error;

            if (data && data.length > 0) {
                for (let key in PRODUCTS) {
                    if (PRODUCTS.hasOwnProperty(key)) {
                        delete PRODUCTS[key];
                    }
                }
                data.forEach(row => {
                    let title = row.title;
                    let variants = row.variants;
                    const stock = Number(row.stock);

                    const { cleanDescription, oldPrice } = decodeProductOfferAndDesc(row.description, row.old_price);

                    if (!variants) {
                        title = formatAgotadoText(title, stock);
                    } else if (typeof variants === "object") {
                        for (let vKey in variants) {
                            if (variants[vKey]) {
                                const vStock = (variants[vKey].stock !== undefined && variants[vKey].stock !== null) 
                                    ? Number(variants[vKey].stock) 
                                    : 1;
                                variants[vKey].label = formatAgotadoText(variants[vKey].label, vStock);
                                if (variants[vKey].old_price !== undefined && variants[vKey].old_price !== null) {
                                    variants[vKey].old_price = Number(variants[vKey].old_price) || null;
                                }
                            }
                        }
                    }

                    PRODUCTS[row.id] = {
                        title: title,
                        category: row.category,
                        subcategory: row.subcategory,
                        brand: row.brand,
                        price: Number(row.price),
                        old_price: oldPrice,
                        images: row.images,
                        stock: stock,
                        variants: variants,
                        description: cleanDescription
                    };
                });
                window.__supabaseSynced = true;
                console.log("Catálogo en vivo sincronizado desde Supabase:", data.length, "productos.");
                return true;
            }
        }
    } catch (e) {
        console.warn("Supabase pausado o sin conexión (usando catálogo local estático):", e.message || e);
        return false;
    }
    return false;
}

function escapeHtmlSafe(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function buildStyledSectionTitleHtml(section) {
    const rawTitle = (section.title || "").trim();
    const ts = (section.content && typeof section.content === "object" && section.content.title_style)
        ? section.content.title_style
        : {};
    const defaultShow = section.type !== "banner";
    const showTitle = ts.showTitle !== undefined ? !!ts.showTitle : defaultShow;

    if (!showTitle || !rawTitle) return "";

    const allowedPresets = ["classic", "ribbon", "gradient", "shimmer", "neon", "decorated", "outline", "float"];
    const allowedFonts = ["montserrat", "playfair", "dancing", "tinos"];
    const allowedSizes = ["sm", "md", "lg", "xl"];

    const preset = allowedPresets.includes(ts.preset) ? ts.preset : "classic";
    const font = allowedFonts.includes(ts.font) ? ts.font : "montserrat";
    const size = allowedSizes.includes(ts.size) ? ts.size : "md";
    const color = /^#[0-9a-fA-F]{3,8}$/.test(ts.color || "") ? ts.color : "#4648bb";
    const accentColor = /^#[0-9a-fA-F]{3,8}$/.test(ts.accentColor || "") ? ts.accentColor : "#84BAF8";
    const uppercaseCls = ts.uppercase ? "st-uppercase" : "";

    const iconMap = {
        none: "",
        sparkles: "✨",
        diamond: "💎",
        fire: "🔥",
        heart: "💖",
        star: "⭐",
        ribbon: "🎀",
        new: "🆕"
    };
    const iconChar = iconMap[ts.icon] || "";
    const iconLeft = iconChar ? `<span class="st-icon" aria-hidden="true">${iconChar}</span>` : "";
    const iconRight = (iconChar && (preset === "ribbon" || preset === "decorated" || preset === "shimmer"))
        ? `<span class="st-icon" aria-hidden="true">${iconChar}</span>`
        : "";

    const wrapCls = preset === "decorated" ? "homepage-section-title-wrap st-wrap-decorated" : "homepage-section-title-wrap";
    return `
        <div class="${wrapCls}" style="--st-wrap-color: ${color}; --st-wrap-accent: ${accentColor};">
            <h2 class="homepage-section-title st-preset-${preset} st-font-${font} st-size-${size} ${uppercaseCls}" style="--st-color: ${color}; --st-accent: ${accentColor};">
                ${iconLeft}<span class="st-text">${escapeHtmlSafe(rawTitle)}</span>${iconRight}
            </h2>
        </div>
    `;
}

async function renderHomepageDynamic() {
    if (!window.supabaseClient) return;

    try {
        const queryPromise = window.supabaseClient
            .from("homepage_sections")
            .select("*")
            .order("position", { ascending: true });
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Sections timeout")), 6000));
        const { data: sections, error } = await Promise.race([queryPromise, timeoutPromise]);

        if (error) throw error;

        if (sections && sections.length > 0) {
            const mainEl = document.querySelector("main");
            if (!mainEl) return;

            mainEl.innerHTML = "";

            sections.forEach(section => {
                if (section.type === "slider") {
                    const validIds = Array.isArray(section.product_ids)
                        ? section.product_ids.filter(pid => !!PRODUCTS[pid])
                        : [];
                    if (validIds.length === 0) return;

                    const sec = document.createElement("section");
                    sec.className = "product-slider-section";
                    sec.innerHTML = `
                        ${buildStyledSectionTitleHtml(section)}
                        <div class="product-slider-container">
                            <button class="product-slider-btn prev">&#10094;</button>
                            <div class="product-slider-track" id="${escapeHtmlSafe(section.id)}">
                                ${validIds.map(pid => `<div class="product-card" data-id="${escapeHtmlSafe(pid)}"></div>`).join("")}
                            </div>
                            <button class="product-slider-btn next">&#10095;</button>
                        </div>
                    `;
                    mainEl.appendChild(sec);
                } else if (section.type === "grid") {
                    const validIds = Array.isArray(section.product_ids)
                        ? section.product_ids.filter(pid => !!PRODUCTS[pid])
                        : [];
                    if (validIds.length === 0) return;

                    const titleHtml = buildStyledSectionTitleHtml(section);
                    if (titleHtml) {
                        const titleWrap = document.createElement("div");
                        titleWrap.style.width = "100%";
                        titleWrap.innerHTML = titleHtml;
                        mainEl.appendChild(titleWrap.firstElementChild);
                    }
                    const grid = document.createElement("div");
                    grid.className = "product-grid";
                    grid.innerHTML = validIds.map(pid => `<div class="product-card" data-id="${escapeHtmlSafe(pid)}"></div>`).join("");
                    mainEl.appendChild(grid);
                } else if (section.type === "banner" && section.content && section.content.image_url) {
                    const titleHtml = buildStyledSectionTitleHtml(section);
                    if (titleHtml) {
                        const titleWrap = document.createElement("div");
                        titleWrap.style.width = "100%";
                        titleWrap.innerHTML = titleHtml;
                        mainEl.appendChild(titleWrap.firstElementChild);
                    }
                    const banner = document.createElement("div");
                    banner.className = "homepage-banner-section";
                    banner.style.width = "100%";
                    banner.style.maxWidth = "1200px";
                    banner.style.margin = "20px auto 30px";
                    banner.style.borderRadius = "15px";
                    banner.style.overflow = "hidden";
                    banner.style.border = "2px solid #6f74ff30";
                    banner.style.boxShadow = "0 8px 20px rgba(70,72,187,0.08)";
                    
                    let bannerHtml = `<img src="${escapeHtmlSafe(section.content.image_url)}" style="width: 100%; height: auto; max-height: 280px; object-fit: cover; display: block;">`;
                    if (section.content.link_url) {
                        bannerHtml = `<a href="${escapeHtmlSafe(section.content.link_url)}">${bannerHtml}</a>`;
                    }
                    banner.innerHTML = bannerHtml;
                    mainEl.appendChild(banner);
                }
            });
        }
    } catch (e) {
        console.warn("Fallo al cargar diseño dinámico desde Supabase, usando respaldo estático:", e.message || e);
    }
}

function renderAllCardsAndLayout() {
    sanitizeAllProductsAgotado();
    loadHeader();
    loadCart();
    loadFavorites();

    if(document.body.classList.contains("cart-page")) {
        renderCartPage();
    } else {
        renderCart();
    }

    const isFavoritesPage = document.body.classList.contains("favorites-page");

    if(isFavoritesPage){
        const container = document.getElementById("favorites-container");
        if(!container) return;
        container.innerHTML = "";

        FAVORITES.forEach(id=>{
            const product = PRODUCTS[id];
            if(!product) return;

            const card = document.createElement("div");
            card.classList.add("product-card");
            card.dataset.id = id;

            renderProductCard(card, product);
            container.appendChild(card);
        });

        initSliders();
        document.querySelectorAll('.product-card').forEach(card=>initLightboxTrigger(card));
    } else {
        document.querySelectorAll('.product-card').forEach(card=>{
            const id = card.dataset.id;
            const product = PRODUCTS[id];
            if(!product) {
                if (window.__supabaseSynced) card.remove();
                return;
            }
            renderProductCard(card, product);
        });
        initSliders();
        
        const isHomepage = !document.body.dataset.category && 
                           !document.body.classList.contains("cart-page") && 
                           !document.body.classList.contains("favorites-page");
        if (isHomepage) {
            initHomepageSliders();
        }
    }

    if(document.body.dataset.category){
        renderCategory();
    }

    attachSortControlsToAllSections();
    updateFavoritesCount();
}

/* =========================
   ORDENAMIENTO DE PRODUCTOS POR SECCIÓN
   ========================= */
const SECTION_SORT_OPTIONS = [
    { id: "default", label: "Orden original", icon: "fa-list-ul" },
    { id: "price-asc", label: "Precio: menor a mayor", icon: "fa-arrow-up-1-9" },
    { id: "price-desc", label: "Precio: mayor a menor", icon: "fa-arrow-down-9-1" },
    { id: "offers-first", label: "En oferta primero", icon: "fa-tag" },
    { id: "available-first", label: "Disponibles primero", icon: "fa-circle-check" },
    { id: "name-asc", label: "Nombre: A - Z", icon: "fa-arrow-down-a-z" },
    { id: "name-desc", label: "Nombre: Z - A", icon: "fa-arrow-down-z-a" }
];

function getCardSortMetrics(card) {
    const id = card.dataset.id;
    const p = PRODUCTS[id];
    const origIndex = Number(card.dataset.origIndex || 0);
    if (!p) {
        return { origIndex, price: 0, maxDiscount: 0, available: 0, title: "" };
    }

    let price = Number(p.price) || 0;
    let maxDiscount = getOfferDiscountPercent(p.price, p.old_price);
    let available = Number(p.stock) > 0 ? 1 : 0;

    if (p.variants && typeof p.variants === "object" && Object.keys(p.variants).length > 0) {
        const entries = getSortedVariantEntries(p);
        const availEntries = entries.filter(([, v]) => Number(v.stock) > 0);
        const refEntries = availEntries.length > 0 ? availEntries : entries;
        const prices = refEntries.map(([, v]) => Number(v.price)).filter(n => !isNaN(n));
        price = prices.length > 0 ? Math.min(...prices) : 0;
        available = availEntries.length > 0 ? 1 : 0;
        maxDiscount = Math.max(0, ...entries.map(([, v]) => getOfferDiscountPercent(v.price, v.old_price)));
    }

    const cleanTitle = (p.title || "").replace(/(\s*-\s*AGOTADO)+\s*$/i, "").trim().toLowerCase();
    return { origIndex, price, maxDiscount, available, title: cleanTitle };
}

function sortProductContainer(container, sortId) {
    if (!container) return;
    const cards = Array.from(container.querySelectorAll(":scope > .product-card"));
    if (cards.length < 2) return;

    cards.forEach((c, idx) => {
        if (c.dataset.origIndex === undefined) c.dataset.origIndex = String(idx);
    });

    const enriched = cards.map(card => ({ card, m: getCardSortMetrics(card) }));

    enriched.sort((a, b) => {
        switch (sortId) {
            case "price-asc":
                return (a.m.price - b.m.price) || (a.m.origIndex - b.m.origIndex);
            case "price-desc":
                return (b.m.price - a.m.price) || (a.m.origIndex - b.m.origIndex);
            case "offers-first":
                return (b.m.maxDiscount - a.m.maxDiscount) || (a.m.price - b.m.price) || (a.m.origIndex - b.m.origIndex);
            case "available-first":
                return (b.m.available - a.m.available) || (a.m.origIndex - b.m.origIndex);
            case "name-asc":
                return a.m.title.localeCompare(b.m.title, "es") || (a.m.origIndex - b.m.origIndex);
            case "name-desc":
                return b.m.title.localeCompare(a.m.title, "es") || (a.m.origIndex - b.m.origIndex);
            default:
                return a.m.origIndex - b.m.origIndex;
        }
    });

    const frag = document.createDocumentFragment();
    enriched.forEach(item => frag.appendChild(item.card));
    container.appendChild(frag);
    container.dataset.activeSort = sortId;

    if (container.classList.contains("product-slider-track")) {
        container.scrollTo({ left: 0, behavior: "smooth" });
    }
}

function createSectionSortBar(targetContainer) {
    const activeSort = targetContainer.dataset.activeSort || "default";
    const activeOpt = SECTION_SORT_OPTIONS.find(o => o.id === activeSort) || SECTION_SORT_OPTIONS[0];

    const bar = document.createElement("div");
    bar.className = "section-sort-bar";
    bar.innerHTML = `
        <div class="sort-dropdown-wrapper">
            <button type="button" class="sort-dropdown-btn ${activeSort !== "default" ? "is-sorted" : ""}" aria-haspopup="listbox" aria-expanded="false">
                <i class="fa-solid fa-arrow-up-wide-short"></i>
                <span>Ordenar: <strong class="sort-current-label">${activeOpt.label}</strong></span>
                <i class="fa-solid fa-chevron-down sort-chevron"></i>
            </button>
            <div class="sort-dropdown-menu" role="listbox">
                ${SECTION_SORT_OPTIONS.map(opt => `
                    <button type="button" class="sort-option-btn ${opt.id === activeSort ? "active" : ""}" data-sort="${opt.id}" role="option">
                        <span><i class="fa-solid ${opt.icon}" style="width:16px; text-align:center; margin-right:6px; opacity:0.8;"></i>${opt.label}</span>
                        ${opt.id === activeSort ? `<i class="fa-solid fa-check"></i>` : ""}
                    </button>
                `).join("")}
            </div>
        </div>
    `;

    const wrapper = bar.querySelector(".sort-dropdown-wrapper");
    const btn = bar.querySelector(".sort-dropdown-btn");
    const labelEl = bar.querySelector(".sort-current-label");
    const menu = bar.querySelector(".sort-dropdown-menu");

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const wasOpen = wrapper.classList.contains("open");
        document.querySelectorAll(".sort-dropdown-wrapper.open").forEach(w => {
            w.classList.remove("open");
            w.querySelector(".sort-dropdown-btn")?.setAttribute("aria-expanded", "false");
        });
        if (!wasOpen) {
            wrapper.classList.add("open");
            btn.setAttribute("aria-expanded", "true");
        }
    });

    menu.addEventListener("click", (e) => {
        const optBtn = e.target.closest(".sort-option-btn");
        if (!optBtn) return;
        e.stopPropagation();
        const sortId = optBtn.dataset.sort;
        const optDef = SECTION_SORT_OPTIONS.find(o => o.id === sortId) || SECTION_SORT_OPTIONS[0];

        sortProductContainer(targetContainer, sortId);
        labelEl.textContent = optDef.label;
        btn.classList.toggle("is-sorted", sortId !== "default");

        menu.querySelectorAll(".sort-option-btn").forEach(b => {
            const isAct = b.dataset.sort === sortId;
            b.classList.toggle("active", isAct);
            b.querySelector(".fa-check")?.remove();
            if (isAct) b.insertAdjacentHTML("beforeend", `<i class="fa-solid fa-check"></i>`);
        });

        wrapper.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
    });

    return bar;
}

function attachSortControlsToAllSections() {
    if (document.body.classList.contains("cart-page")) return;

    // Quitar barras anteriores para evitar duplicados tras recarga asíncrona de Supabase
    document.querySelectorAll(".section-sort-bar").forEach(el => el.remove());

    // 1. Sliders (index.html)
    document.querySelectorAll(".product-slider-section").forEach(sec => {
        const track = sec.querySelector(".product-slider-track");
        const sliderContainer = sec.querySelector(".product-slider-container");
        if (!track || !sliderContainer) return;

        const cards = Array.from(track.querySelectorAll(":scope > .product-card"));
        if (cards.length < 2) return;
        cards.forEach((c, idx) => { c.dataset.origIndex = String(idx); });

        const bar = createSectionSortBar(track);
        sec.insertBefore(bar, sliderContainer);
    });

    // 2. Cuadrículas (.product-grid en index.html, bisuteria, plata, maquillaje, accesorios, subcategorías, favoritos)
    document.querySelectorAll(".product-grid").forEach(grid => {
        const cards = Array.from(grid.querySelectorAll(":scope > .product-card"));
        if (cards.length < 2) return;
        cards.forEach((c, idx) => { c.dataset.origIndex = String(idx); });

        const bar = createSectionSortBar(grid);
        grid.parentNode.insertBefore(bar, grid);
    });
}

document.addEventListener("click", (e) => {
    if (!e.target.closest(".sort-dropdown-wrapper")) {
        document.querySelectorAll(".sort-dropdown-wrapper.open").forEach(w => {
            w.classList.remove("open");
            w.querySelector(".sort-dropdown-btn")?.setAttribute("aria-expanded", "false");
        });
    }
});

document.addEventListener("DOMContentLoaded", () => {
    // 1. Renderizado INSTANTÁNEO garantizado (0 milisegundos de espera)
    renderAllCardsAndLayout();

    // 2. En segundo plano: consultar Supabase de forma asíncrona sin bloquear la pantalla
    (async () => {
        const synced = await initSupabase();
        if (synced) {
            const isHomepage = !document.body.dataset.category && 
                               !document.body.classList.contains("cart-page") && 
                               !document.body.classList.contains("favorites-page");
            if (isHomepage) {
                await renderHomepageDynamic();
            }
            renderAllCardsAndLayout();
        }
    })();
});

function renderCategory(){
    const container = document.querySelector(".product-grid");
    if(!container) return;

    const pageCategory = document.body.dataset.category;
    const pageSubcategory = document.body.dataset.subcategory;

    container.innerHTML = "";

    Object.entries(PRODUCTS).forEach(([id, product]) => {

        // Debe coincidir categoría principal sí o sí
        if(product.category !== pageCategory) return;

        // Si la página tiene subcategoría,
        // el producto también debe coincidir
        if(
            pageSubcategory &&
            product.subcategory !== pageSubcategory
        ) return;

        const card = document.createElement("div");
        card.classList.add("product-card");
        card.dataset.id = id;

        renderProductCard(card, product);
        container.appendChild(card);
    });

    initSliders();
}

/* =========================
   EVENTOS GLOBALES
   ========================= */
document.addEventListener("click", e=>{
    // Carrito
    if(e.target.closest(".add-to-cart")){
        const card = e.target.closest(".product-card");
        const id = card.dataset.id;
        const variantSelect = card.querySelector(".variant-selector");
        const variant = variantSelect ? variantSelect.value : null;
        const qtyEl = card.querySelector(".qty-value");
        const qty = qtyEl ? parseInt(qtyEl.textContent) : 1;
        addToCart(id, variant, qty);
    }

    // Favoritos
    if(e.target.closest(".add-to-favorites")){
        const card = e.target.closest(".product-card");
        toggleFavorite(card.dataset.id);
    }

    // Dropdown carrito
    if(document.body.classList.contains("cart-page")) renderCartList();

});

document.addEventListener("click", e => {
    // Botones de carrito en cart.html
    if(e.target.closest("[data-action='plus']")) {
        const index = Number(e.target.closest("[data-action='plus']").dataset.index);
        updateCartItem(index, 1);
        renderCartPage();
    }

    if(e.target.closest("[data-action='minus']")) {
        const index = Number(e.target.closest("[data-action='minus']").dataset.index);
        updateCartItem(index, -1);
        renderCartPage();
    }

    if(e.target.classList.contains("cart-remove")) {
        const index = Number(e.target.dataset.index);
        removeCartItem(index);
        renderCartPage();
    }
});


async function generateOrderImage() {
  if (!CART.length) {
    showToast("No se puede generar imagen: Carrito vacío", "error");
    return;
  }

  const ahora = new Date();
  const fechaFormateada = ahora.toLocaleString('es-ES', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).replace(',', ' -');

  const orderImage = document.getElementById("order-image");

  // 1. MODIFICADO: Estructura más sólida (sin absolute para evitar saltos en móvil)
  let html = `
    <div id="render-container" style="background:white; padding:40px; width:460px; box-sizing:border-box; border-radius:20px;">
      <div style="display:flex; justify-content:flex-end; font-size:14px; color:#4648bb; transform:translate(27px, -27px)">
        ${fechaFormateada}
      </div>
      <div style="text-align:center; margin-bottom:30px;">
        <img src="logoticket.png" style="width:260px; height:auto; display:inline-block;"> 
      </div>
      <h3 style="color:#4648bb; margin-top:0;">Resumen de pedido</h3>
      <hr style="border:0; border-top:1px solid #eee;">
  `;

  CART.forEach(item => {
    html += `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:15px 0; gap:15px; border-bottom:1px solid #f9f9f9;">
        <div style="display:flex; align-items:center; gap:15px;">
          <img src="${item.image}" style="object-fit:cover; border-radius:12px; width:60px; height:60px; min-width:60px;">
          <div>
            <div style="color:#84BAF8; font-weight:bolder; font-size:16px;">
              ${item.title}${item.variant ? ` (${item.variant})` : ""}
            </div>
            <div style="font-size:13px; opacity:.7;">Cantidad: ${item.qty}</div>
          </div>
        </div>
        <div style="color:green; font-weight:bold; white-space:nowrap;">
          $${(item.price * item.qty).toLocaleString("es-CL")}
        </div>
      </div>
    `;
  });

  html += `
    <h2 style="text-align:center; color:#84BAF8; margin-top:25px;">
      Total: $${CART.reduce((total, item) => total + (item.price * item.qty), 0).toLocaleString("es-CL")}
    </h2>
    </div>
  `;

  orderImage.innerHTML = html;

  // 2. MODIFICADO: Esperar a que las imágenes carguen con un pequeño margen extra para móvil
  const images = orderImage.querySelectorAll("img");
  await Promise.all([...images].map(img => {
    return new Promise(resolve => {
      if (img.complete) resolve();
      else {
        img.onload = resolve;
        img.onerror = resolve; // Evitar que se bloquee si una imagen falla
      }
    });
  }));

  // Pequeña pausa extra para asegurar el renderizado del motor móvil
  await new Promise(r => setTimeout(r, 300));

  // 3. MODIFICADO: Configuración de html2canvas optimizada
  const canvas = await html2canvas(orderImage, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true, // Crucial para imágenes de productos si vienen de otro dominio
    allowTaint: true,
    logging: false,
    width: 460, // Forzamos el ancho exacto
  });

  try {
    const image = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = image;
    a.download = "Pedido Musamí.cl.png";
    a.click();
    showToast("Pedido descargado");
  } catch (err) {
    console.error("Error generando imagen:", err);
    showToast("Error al generar imagen", "error");
  }
}



//TOAST

function showToast(
message,
type="success",
duration=2000
){

let container =
document.getElementById(
"toast-container"
);

// si no existe lo crea solo
if(!container){

container =
document.createElement("div");

container.id="toast-container";

document.body.appendChild(
container
);

}

const toast =
document.createElement("div");

toast.className=`toast ${type}`;
toast.textContent=message;

container.appendChild(toast);


// fuerza reflow
toast.offsetHeight;

toast.classList.add("show");


setTimeout(()=>{

toast.classList.remove("show");

setTimeout(()=>{
toast.remove();
},300);

},duration);

}



let __homepageSliderResizeCallbacks = [];
window.addEventListener("resize", () => {
    __homepageSliderResizeCallbacks.forEach(fn => { try { fn(); } catch (_) {} });
});

function initHomepageSliders() {
    __homepageSliderResizeCallbacks = [];
    document.querySelectorAll(".product-slider-container").forEach(container => {
        const track = container.querySelector(".product-slider-track");
        const next = container.querySelector(".next");
        const prev = container.querySelector(".prev");

        if (!track || !next || !prev) return;

        const scrollAmount = 300;

        next.onclick = () => {
            track.scrollBy({ left: scrollAmount, behavior: "smooth" });
        };

        prev.onclick = () => {
            track.scrollBy({ left: -scrollAmount, behavior: "smooth" });
        };

        function updateFade() {
            const scrollLeft = track.scrollLeft;
            const maxScroll = track.scrollWidth - track.clientWidth;

            // izquierda
            if (scrollLeft > 10) {
                container.classList.add("show-left");
            } else {
                container.classList.remove("show-left");
            }

            // derecha
            if (scrollLeft < maxScroll - 10) {
                container.classList.add("show-right");
            } else {
                container.classList.remove("show-right");
            }
        }

        // ejecutar al inicio
        updateFade();

        // escuchar scroll
        track.onscroll = updateFade;

        // también cuando cambie tamaño (importante en responsive)
        __homepageSliderResizeCallbacks.push(updateFade);
    });
}