
/* DOMKINGS ENTERPRISE
   Homepage, search, pagination and backend integration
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

  const PRODUCTS_PER_PAGE = 20;
  const STORAGE_KEY = "viewing-domkings-products";

  const state = {
    products: [],
    selectedType: "all",
    selectedChargerKind: "all",
    searchTerm: "",
    currentPage: 1,
    totalPages: 1
  };

  /* =========================
     CREATE SEARCH AND PAGINATION
  ========================= */

  let searchInput = null;
  let paginationContainer = null;
  let previousButton = null;
  let nextButton = null;
  let pageInfo = null;

  function createSearchAndPagination() {
    if (!productGrid) return;

    const searchWrapper = document.createElement("div");
    searchWrapper.className = "product-search-wrap";

    searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "product-search-input";
    searchInput.placeholder = "Search power banks, chargers...";
    searchInput.setAttribute("aria-label", "Search products");

    searchWrapper.appendChild(searchInput);
    productGrid.parentNode.insertBefore(searchWrapper, productGrid);

    paginationContainer = document.createElement("div");
    paginationContainer.className = "product-pagination";
    paginationContainer.hidden = true;

    previousButton = document.createElement("button");
    previousButton.type = "button";
    previousButton.className = "pagination-btn";
    previousButton.textContent = "Previous";

    pageInfo = document.createElement("span");
    pageInfo.className = "pagination-info";

    nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className = "pagination-btn";
    nextButton.textContent = "Next";

    paginationContainer.append(
      previousButton,
      pageInfo,
      nextButton
    );

    productGrid.insertAdjacentElement(
      "afterend",
      paginationContainer
    );

    searchInput.addEventListener("input", () => {
      state.searchTerm = searchInput.value.trim().toLowerCase();
      renderProducts();
    });

    previousButton.addEventListener("click", () => {
      if (state.currentPage <= 1) return;

      state.currentPage--;
      loadProducts();
    });

    nextButton.addEventListener("click", () => {
      if (state.currentPage >= state.totalPages) return;

      state.currentPage++;
      loadProducts();
    });
  }

  createSearchAndPagination();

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
     OPEN PRODUCT
  ========================= */

  function openProduct(product) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(product)
      );

      window.location.href = "/domkings-buy";
    } catch (error) {
      console.error("DOMKINGS: Could not save product:", error);
      alert("Unable to open this product. Please try again.");
    }
  }

  /* =========================
     PRODUCT CARD
  ========================= */

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute(
      "aria-label",
      `View ${getProductName(product)}`
    );

    card.addEventListener("click", () => {
      openProduct(product);
    });

    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openProduct(product);
      }
    });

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
        if (
          getChargerKind(product) !==
          state.selectedChargerKind
        ) {
          return false;
        }
      }

      if (state.searchTerm) {
        const searchableText = [
          getProductName(product),
          product.description,
          product.brand,
          product.capacity,
          product.color,
          product.type,
          product.chargerType,
          product.charger_type
        ].join(" ").toLowerCase();

        if (!searchableText.includes(state.searchTerm)) {
          return false;
        }
      }

      return true;
    });
  }

  /* =========================
     PAGINATION DISPLAY
  ========================= */

  function updatePagination() {
    if (!paginationContainer) return;

    paginationContainer.hidden = state.totalPages <= 1;

    if (pageInfo) {
      pageInfo.textContent =
        `Page ${state.currentPage} of ${state.totalPages}`;
    }

    if (previousButton) {
      previousButton.disabled = state.currentPage <= 1;
    }

    if (nextButton) {
      nextButton.disabled =
        state.currentPage >= state.totalPages;
    }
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
        emptyMessage.textContent = state.searchTerm
          ? "No products match your search."
          : "No products found in this category.";

        emptyMessage.hidden = false;
      }

      productGrid.setAttribute("aria-busy", "false");
      updatePagination();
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

    updatePagination();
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
     20 PRODUCTS PER PAGE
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
            action: "load_products",
            page: state.currentPage,
            limit: PRODUCTS_PER_PAGE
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

      const pagination = data.pagination || {};

      state.totalPages = Math.max(
        1,
        Number(pagination.totalPages) ||
        Number(pagination.total_pages) ||
        (state.products.length === PRODUCTS_PER_PAGE
          ? state.currentPage + 1
          : state.currentPage)
      );

      hideLoading();
      renderProducts();

      console.log(
        "DOMKINGS: Products loaded:",
        state.products.length,
        "Page:",
        state.currentPage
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
