
/* DOMKINGS ENTERPRISE
   Product buying page
*/

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const STORAGE_KEY = "viewing-domkings-products";

  const loading = document.getElementById("product-loading");
  const errorSection = document.getElementById("product-error");
  const errorText = document.getElementById("error-text");
  const productSection = document.getElementById("product-section");

  const productImage = document.getElementById("product-image");
  const imagePlaceholder = document.getElementById("image-placeholder");

  const productName = document.getElementById("product-name");
  const productPrice = document.getElementById("product-price");
  const productDescription = document.getElementById("product-description");
  const productCategory = document.getElementById("product-category");

  const productBrand = document.getElementById("product-brand");
  const productCapacity = document.getElementById("product-capacity");
  const productColor = document.getElementById("product-color");
  const productChargerType = document.getElementById("product-charger-type");
  const productStock = document.getElementById("product-stock");

  const brandRow = document.getElementById("brand-row");
  const capacityRow = document.getElementById("capacity-row");
  const colorRow = document.getElementById("color-row");
  const chargerRow = document.getElementById("charger-row");
  const stockRow = document.getElementById("stock-row");

  const buyButton = document.getElementById("buy-button");
  const buyButtonText = document.getElementById("buy-button-text");
  const buySpinner = document.getElementById("buy-spinner");

  const buyActionArea = document.getElementById("buy-action-area");
  const orderSuccess = document.getElementById("order-success");

  const imageModal = document.getElementById("image-modal");
  const zoomedImage = document.getElementById("zoomed-image");
  const zoomButton = document.getElementById("zoom-button");
  const closeModal = document.getElementById("close-modal");

  const quantitySection = document.getElementById("quantity-section");
const quantityInput = document.getElementById("product-quantity");
const quantityMinus = document.getElementById("quantity-minus");
const quantityPlus = document.getElementById("quantity-plus");
const quantityError = document.getElementById("quantity-error");

  let selectedProduct = null;
  let isBuying = false;
  let availableStock = 0;

  /* =========================
     HELPERS
  ========================= */

  function formatPrice(value) {
    if (value === null || value === undefined || value === "") {
      return "Price unavailable";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
      return String(value);
    }

    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0
    }).format(number);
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

  function showOptionalRow(row, element, value) {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim()
    ) {
      element.textContent = String(value);
      row.hidden = false;
    } else {
      row.hidden = true;
    }
  }

  function showError(text) {
    loading.hidden = true;
    productSection.hidden = true;
    errorText.textContent = text;
    errorSection.hidden = false;
  }

  /* =========================
     GET CUSTOMER ACCOUNT
  ========================= */

  function getAccount() {
    // First check the global account object.
    if (
      window.faccount &&
      typeof window.faccount === "object"
    ) {
      return window.faccount;
    }

    // Then check the account saved in localStorage.
    try {
      const savedAccount = localStorage.getItem("faccount");

      if (savedAccount) {
        const account = JSON.parse(savedAccount);

        if (account && typeof account === "object") {
          return account;
        }
      }
    } catch (error) {
      console.error(
        "DOMKINGS: Could not read saved account:",
        error
      );
    }

    return null;
  }

  function getAccountId() {
    const account = getAccount();

    if (
      !account ||
      account.id === undefined ||
      account.id === null ||
      String(account.id).trim() === ""
    ) {
      return null;
    }

    return String(account.id).trim();
  }

  /* =========================
     LOAD SELECTED PRODUCT
  ========================= */

  function loadSelectedProduct() {
    try {
      const savedProduct = localStorage.getItem(STORAGE_KEY);

      if (!savedProduct) {
        showError(
          "No product was selected. Please return to the store."
        );
        return;
      }

      selectedProduct = JSON.parse(savedProduct);

      if (
        !selectedProduct ||
        typeof selectedProduct !== "object"
      ) {
        throw new Error("Invalid product data.");
      }

      displayProduct(selectedProduct);

    } catch (error) {
      console.error(
        "DOMKINGS BUY: Product loading error:",
        error
      );

      showError(
        "Unable to load this product. Please select it again."
      );
    }
  }

  /* =========================
   PRODUCT QUANTITY
========================= */

function showQuantityError(message) {
  quantityError.textContent = message;
  quantityError.hidden = false;
}

function clearQuantityError() {
  quantityError.textContent = "";
  quantityError.hidden = true;
}

function updateQuantity(value) {
  const quantity = Number(value);

  if (
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    showQuantityError("Please enter a valid quantity.");
    return false;
  }

  if (quantity > availableStock) {
    showQuantityError(
      `Only ${availableStock} item(s) are available.`
    );
    return false;
  }

  quantityInput.value = quantity;
  clearQuantityError();

  return true;
}

quantityMinus.addEventListener("click", () => {
  const current = Number(quantityInput.value) || 1;

  if (current > 1) {
    updateQuantity(current - 1);
  }
});

quantityPlus.addEventListener("click", () => {
  const current = Number(quantityInput.value) || 1;
  updateQuantity(current + 1);
});

quantityInput.addEventListener("input", () => {
  clearQuantityError();
});

quantityInput.addEventListener("change", () => {
  updateQuantity(quantityInput.value);
});

  /* =========================
     DISPLAY PRODUCT
  ========================= */

  function displayProduct(product) {
    const name = product.name ?? product.title ?? "Unnamed product";
    const imageUrl = getProductImage(product);

    productName.textContent = name;
    productPrice.textContent = formatPrice(product.price);

    productDescription.textContent =
      product.description ||
      "No description available for this product.";

    productCategory.textContent =
      String(product.type || "Product").replace(
        /^\w/,
        letter => letter.toUpperCase()
      );

    if (imageUrl) {
      productImage.src = imageUrl;
      productImage.alt = name;
      productImage.hidden = false;
      imagePlaceholder.hidden = true;

      productImage.addEventListener("error", () => {
        productImage.hidden = true;
        imagePlaceholder.hidden = false;
      }, { once: true });

    } else {
      productImage.hidden = true;
      imagePlaceholder.hidden = false;
    }

    showOptionalRow(brandRow, productBrand, product.brand);
    showOptionalRow(capacityRow, productCapacity, product.capacity);
    showOptionalRow(colorRow, productColor, product.color);

    const chargerType =
      product.chargerType ??
      product.charger_type ??
      product.subtype ??
      product.kind;

    showOptionalRow(
      chargerRow,
      productChargerType,
      chargerType
    );

    if (
  product.stock_quantity !== undefined &&
  product.stock_quantity !== null
) {
  availableStock = Math.max(
    0,
    Math.floor(Number(product.stock_quantity))
  );

  productStock.textContent =
    availableStock > 0
      ? `${availableStock} available`
      : "Out of stock";

  stockRow.hidden = false;

  quantityInput.value = 1;
  quantityInput.max = availableStock;

  quantitySection.hidden = availableStock <= 0;

  if (availableStock <= 0) {
    buyButton.disabled = true;
    buyButtonText.textContent = "Out of stock";
  }

} else {
  stockRow.hidden = true;
  quantitySection.hidden = true;
  availableStock = 0;
  buyButton.disabled = true;
  buyButtonText.textContent = "Stock unavailable";
}
      loading.hidden = true;
  errorSection.hidden = true;
  productSection.hidden = false;
}

  /* =========================
     IMAGE ZOOM
  ========================= */

  function openImageModal() {
    if (!selectedProduct) return;

    const imageUrl = getProductImage(selectedProduct);

    if (!imageUrl) return;

    zoomedImage.src = imageUrl;
    zoomedImage.alt = productName.textContent;
    imageModal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeImageModal() {
    imageModal.hidden = true;
    document.body.style.overflow = "";
    zoomedImage.removeAttribute("src");
  }

  zoomButton.addEventListener("click", openImageModal);
  productImage.addEventListener("click", openImageModal);
  closeModal.addEventListener("click", closeImageModal);

  imageModal.addEventListener("click", event => {
    if (event.target === imageModal) {
      closeImageModal();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !imageModal.hidden) {
      closeImageModal();
    }
  });

  /* =========================
     BUY BUTTON STATE
  ========================= */

  function setBuying(value) {
    isBuying = value;
    buyButton.disabled = value;

    buyButtonText.textContent = value
      ? "Buying..."
      : "Buy product";

    buySpinner.hidden = !value;
  }

  /* =========================
     ORDER PRODUCT
  ========================= */

  buyButton.addEventListener("click", async () => {
    if (isBuying || !selectedProduct) return;

    const API_URL = window.CONFIG?.API_URL;

    if (!API_URL) {
      alert("Backend configuration is missing.");
      return;
    }

    const accountId = getAccountId();

    if (!accountId) {
      alert("Please sign in to your account before ordering.");
      return;
    }

    if (
      selectedProduct.id === undefined ||
      selectedProduct.id === null
    ) {
      alert("This product has no valid product ID.");
      return;
    }

    const quantity = Number(quantityInput.value);

if (availableStock <= 0) {
  alert("Sorry, this product is out of stock.");
  return;
}

if (!updateQuantity(quantity)) {
  return;
}

    setBuying(true);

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
  action: "order_products",
  product_id: selectedProduct.id,
  account_id: accountId,
  quantity: quantity
})
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to submit your order."
        );
      }

      buyActionArea.hidden = true;
      orderSuccess.hidden = false;

      console.log(
        "DOMKINGS: Order submitted successfully:",
        result.order
      );

    } catch (error) {
      console.error("DOMKINGS BUY ERROR:", error);

      alert(
        error.message ||
        "Something went wrong while placing your order."
      );

    } finally {
      if (!orderSuccess.hidden) {
        buyButton.disabled = true;
      } else {
        setBuying(false);
      }
    }
  });

  /* =========================
     START
  ========================= */

  loadSelectedProduct();

});
