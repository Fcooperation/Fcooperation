
/* DOMKINGS ENTERPRISE
   Homepage and backend integration
*/

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const greetingText = document.getElementById("greeting-text");
  const usernameText = document.getElementById("customer-username");

  const productGrid = document.getElementById("product-grid");
  const loadingMessage = document.getElementById("products-loading");
  const emptyMessage = document.getElementById("products-empty");

  const categoryButtons = document.querySelectorAll("[data-product-type]");
  const chargerFilters = document.getElementById("charger-filters");
  const chargerButtons = document.querySelectorAll("[data-charger-kind]");

  const state = {
    products: [],
    selectedType: "all",
    selectedChargerKind: "all"
  };

  /* =========================
     GREETING
  ========================= */

  function setGreeting() {
    if (!greetingText) return;

    const hour = new Date().getHours();

    let greeting = "Good evening";

    if (hour >= 5 && hour < 12) {
      greeting = "Good morning";
    } else if (hour >= 12 && hour < 17) {
      greeting = "Good afternoon";
    }

    greetingText.textContent = greeting;
  }

  /* =========================
     USERNAME
  ========================= */

  function setUsername() {
    if (!usernameText) return;

    const account = window.faccount ||
      (typeof faccount !== "undefined" ? faccount : null);

    const username =
      account &&
      typeof account.username === "string" &&
      account.username.trim()
        ? account.username.trim()
        : "user";

    usernameText.textContent = username;
  }

  setGreeting();
  setUsername();

  /* =========================
     PRODUCT HELPERS
  ========================= */

  function normalize(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase()
      .replace(/[\s_-]+/g, "");
  }

  function getProductType(product) {
    return normalize(product.type);
  }

  function getChargerKind(product) {
    const rawValue =
      product.chargerType ??
      product.charger_type ??
      product.subtype ??
      product.kind ??
      product.chargerCategory ??
      product.charger_category ??
      "";

    const value = normalize(rawValue);

    if ([
      "cord",
      "cable",
      "cables",
      "cordonly",
      "cableonly"
    ].includes(value)) return "cord";

    if ([
      "complete",
      "completecharger",
      "fullcharger",
      "chargercomplete"
    ].includes(value)) return "complete";

    if ([
      "head",
      "chargerhead",
      "adapter",
      "adapterhead",
      "charginghead"
    ].includes(value)) return "head";

    return value;
  }

  function getProductName(product) {
    return String(product.name ?? product.title ?? "Unnamed product");
  }

  function getProductImage(product) {
    return (
      product.image ??
      product.imageUrl ??
      product.image_url ??
      product.photo ??
      product.picture ??
      ""
    );
  }

  function getProductPrice(product) {
    const rawPrice =
      product.price ??
      product.amount ??
      product.sellingPrice;

    if (
      rawPrice === null ||
      rawPrice === undefined ||
      rawPrice === ""
    ) {
      return "Price unavailable";
    }

    const numericPrice = Number(rawPrice);

    if (!Number.isFinite(numericPrice)) {
      return String(rawPrice);
    }

    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(numericPrice);
  }

  /* =========================
     PRODUCT CARD
  ========================= */

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const imageUrl = getProductImage(product);

    if (imageUrl) {
      const image = document.createElement("img");

      image.className = "product-card-image";
      image.src = imageUrl;
      image.alt = getProductName(product);
      image.loading = "lazy";
      image.decoding = "async";

      image.addEventListener("error", () => {
        image.remove();
      });

      card.appendChild(image);
    } else {
      const placeholder = document.createElement("div");

      placeholder.className = "product-card-image";
      placeholder.setAttribute("aria-hidden", "true");
      placeholder.style.display = "grid";
      placeholder.style.placeItems = "center";
      placeholder.style.color = "#16834a";
      placeholder.style.fontSize = "2rem";
      placeholder.textContent = "⚡";

      card.appendChild(placeholder);
    }

    const content = document.createElement("div");
    content.className = "product-card-content";

    const title = document.createElement("h3");
    title.className = "product-card-title";
    title.textContent = getProductName(product);

    const price = document.createElement("p");
    price.className = "product-card-price";
    price.textContent = getProductPrice(product);

    const type = document.createElement("span");
    type.className = "product-card-type";

    type.textContent =
      getProductType(product) === "powerbank"
        ? "Power bank"
        : "Charger";

    content.append(title, price, type);
    card.appendChild(content);

    if (product.id !== undefined && product.id !== null) {
      card.dataset.productId = String(product.id);
    }

    return card;
  }

  /* =========================
     FILTER PRODUCTS
  ========================= */

  function getFilteredProducts() {
    return state.products.filter(product => {
      const type = getProductType(product);

      if (
        state.selectedType !== "all" &&
        type !== state.selectedType
      ) {
        return false;
      }

      if (
        state.selectedType === "charger" &&
        state.selectedChargerKind !== "all"
      ) {
        return (
          getChargerKind(product) ===
          state.selectedChargerKind
        );
      }

      return true;
    });
  }

  /* =========================
     RENDER PRODUCTS
  ========================= */

  function renderProducts() {
    if (!productGrid) return;

    productGrid.replaceChildren();

    const products = getFilteredProducts();

    if (products.length === 0) {
      if (emptyMessage) {
        emptyMessage.textContent =
          "No products found in this category.";
        emptyMessage.hidden = false;
      }

      productGrid.setAttribute("aria-busy", "false");
      return;
    }

    if (emptyMessage) {
      emptyMessage.hidden = true;
    }

    const fragment = document.createDocumentFragment();

    products.forEach(product => {
      fragment.appendChild(createProductCard(product));
    });

    productGrid.appendChild(fragment);
    productGrid.setAttribute("aria-busy", "false");
  }

  /* =========================
     FILTER BUTTON STATES
  ========================= */

  function setActiveButton(buttons, selectedButton) {
    buttons.forEach(button => {
      const active = button === selectedButton;

      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function updateChargerFilterVisibility() {
    if (!chargerFilters) return;

    chargerFilters.hidden =
      state.selectedType !== "charger";
  }

  categoryButtons.forEach(button => {
    button.addEventListener("click", () => {
      state.selectedType =
        button.dataset.productType || "all";

      state.selectedChargerKind = "all";

      setActiveButton(categoryButtons, button);

      const allButton = document.querySelector(
        '[data-charger-kind="all"]'
      );

      if (allButton) {
        setActiveButton(chargerButtons, allButton);
      }

      updateChargerFilterVisibility();
      renderProducts();
    });
  });

  chargerButtons.forEach(button => {
    button.addEventListener("click", () => {
      state.selectedChargerKind =
        button.dataset.chargerKind || "all";

      setActiveButton(chargerButtons, button);
      renderProducts();
    });
  });

  /* =========================
     LOADING STATE
  ========================= */

  function showLoading() {
    if (loadingMessage) {
      loadingMessage.hidden = false;
    }

    if (emptyMessage) {
      emptyMessage.hidden = true;
    }

    if (productGrid) {
      productGrid.setAttribute("aria-busy", "true");
    }
  }

  function hideLoading() {
    if (loadingMessage) {
      loadingMessage.remove();
    }

    if (productGrid) {
      productGrid.setAttribute("aria-busy", "false");
    }
  }

  function showError(message) {
    hideLoading();

    if (productGrid) {
      productGrid.replaceChildren();
    }

    if (emptyMessage) {
      emptyMessage.textContent = message;
      emptyMessage.hidden = false;
    }
  }

  /* =========================
     RESPONSE HANDLING
  ========================= */

  function extractProducts(data) {
    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data.products)) {
      return data.products;
    }

    if (Array.isArray(data.data)) {
      return data.data;
    }

    return [];
  }

  /* =========================
     LOAD PRODUCTS FROM BACKEND
  ========================= */

  async function loadProducts() {
    const API_URL = window.CONFIG?.API_URL;

    if (!API_URL) {
      showError("Backend configuration is missing.");
      console.error("DOMKINGS: CONFIG.API_URL not found.");
      return;
    }

    showLoading();

    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, "")}/domkings`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },

          body: JSON.stringify({
            action: "load_products"
          })
        }
      );

      if (!response.ok) {
        throw new Error(
          `Server returned ${response.status}`
        );
      }

      const data = await response.json();

      if (data.success === false) {
        throw new Error(
          data.message || "Unable to load products."
        );
      }

      state.products = extractProducts(data).filter(product =>
        product &&
        ["powerbank", "charger"].includes(
          getProductType(product)
        )
      );

      hideLoading();
      renderProducts();

      console.log(
        "DOMKINGS: Products loaded:",
        state.products.length
      );

    } catch (error) {
      console.error(
        "DOMKINGS: Product loading failed:",
        error
      );

      showError(
        "Unable to load products. Please try again later."
      );
    }
  }

  /* =========================
     START
  ========================= */

  loadProducts();

});
