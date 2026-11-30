/* DOMKINGS ENTERPRISE
   Customer orders retrieval and pagination.
*/

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* =========================
     CONFIGURATION
  ========================= */

  const API_URL = window.CONFIG?.API_URL;

  const ORDERS_PER_PAGE = 20;

  let currentPage = 1;
  let hasMoreOrders = false;
  let isLoading = false;
  let totalOrdersLoaded = 0;

  /* =========================
     ELEMENTS
  ========================= */

  const ordersLoading =
    document.getElementById("orders-loading");

  const ordersError =
    document.getElementById("orders-error");

  const errorText =
    document.getElementById("error-text");

  const ordersEmpty =
    document.getElementById("orders-empty");

  const ordersSection =
    document.getElementById("orders-section");

  const ordersList =
    document.getElementById("orders-list");

  const orderCount =
    document.getElementById("order-count");

  const loadMoreArea =
    document.getElementById("load-more-area");

  const loadMoreButton =
    document.getElementById("load-more-button");

  const loadMoreText =
    document.getElementById("load-more-text");

  const loadMoreSpinner =
    document.getElementById("load-more-spinner");

  const allOrdersLoaded =
    document.getElementById("all-orders-loaded");

  const refreshButton =
    document.getElementById("refresh-orders");

  const retryButton =
    document.getElementById("retry-orders");
  
 

  /* =========================
     ACCOUNT
  ========================= */

  function getAccount() {
    if (
      window.faccount &&
      typeof window.faccount === "object"
    ) {
      return window.faccount;
    }

    try {
      const storedAccount =
        localStorage.getItem("faccount");

      if (!storedAccount) {
        return null;
      }

      return JSON.parse(storedAccount);

    } catch (error) {
      console.error("Account parsing error:", error);
      return null;
    }
  }

  function getAccountId() {
    const account = getAccount();

    if (!account || account.id === undefined || account.id === null) {
      return null;
    }

    return String(account.id).trim() || null;
  }


     
/* =========================
   COMPLETE ORDER - PAYSTACK
   SHOW PAYMENT BREAKDOWN
========================= */

async function completeOrder(order, button) {
  if (button.disabled) return;

  const account = getAccount();
  const accountId = getAccountId();

  if (!accountId) {
    alert("Please sign in to continue.");
    return;
  }

  const email = String(
    account?.email || ""
  ).trim();

  if (!email) {
    alert(
      "Your account email could not be found. Please sign in again."
    );
    return;
  }

  if (!API_URL) {
    alert("API configuration is missing.");
    return;
  }

  if (!order.delivery_location) {
    alert("Please set your delivery location first.");
    return;
  }

  const originalText = button.textContent;

  button.disabled = true;
  button.textContent = "Calculating payment...";

  // Find this order's payment panel.
  const card = button.closest(".order-card");

  const oldPanel = card.querySelector(
    ".payment-breakdown"
  );

  if (oldPanel) {
    oldPanel.remove();
  }

  try {
    const response = await fetch(
      `${API_URL.replace(/\/$/, "")}/domkings`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "complete_order",
          account_id: accountId,
          email,
          order_id: order.id
        })
      }
    );

    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error(
        "The server returned an invalid response."
      );
    }

    if (
      !response.ok ||
      !result.success ||
      !result.checkout_url
    ) {
      throw new Error(
        result.message ||
        "Unable to calculate payment."
      );
    }

    const breakdown = result.payment_breakdown;

    if (
      !breakdown ||
      !Number.isFinite(Number(breakdown.product_total)) ||
      !Number.isFinite(Number(breakdown.delivery_fee)) ||
      !Number.isFinite(Number(breakdown.service_fee)) ||
      !Number.isFinite(Number(breakdown.total))
    ) {
      throw new Error(
        "The server returned an incomplete payment breakdown."
      );
    }

    // Validate the breakdown is internally consistent.
    const calculatedTotal =
      Number(breakdown.product_total) +
      Number(breakdown.delivery_fee) +
      Number(breakdown.service_fee);

    if (
      Math.round(calculatedTotal) !==
      Math.round(Number(breakdown.total))
    ) {
      throw new Error(
        "Payment breakdown is inconsistent. Please try again."
      );
    }

    /* =========================
       CREATE PAYMENT PANEL
    ========================= */

    const panel = createElement(
      "div",
      "payment-breakdown"
    );

    const heading = createElement(
      "h4",
      "",
      "Payment Summary"
    );

    function addPaymentRow(label, amount, className = "") {
      const row = createElement(
        "div",
        `payment-breakdown-row ${className}`
      );

      const name = createElement(
        "span",
        "",
        label
      );

      const value = createElement(
        "strong",
        "",
        formatPrice(amount)
      );

      row.append(name, value);

      return row;
    }

    const productRow = addPaymentRow(
      "Product total",
      breakdown.product_total
    );

    const deliveryRow = addPaymentRow(
      "Delivery fee",
      breakdown.delivery_fee
    );

    const serviceRow = addPaymentRow(
      "Service fee",
      breakdown.service_fee
    );

    const divider = createElement(
      "hr",
      "payment-breakdown-divider"
    );

    const totalRow = addPaymentRow(
      "Total to pay",
      breakdown.total,
      "payment-breakdown-total"
    );

    const note = createElement(
      "p",
      "payment-breakdown-note",
      "Please review your payment details before proceeding."
    );

    const proceedButton = createElement(
      "button",
      "proceed-payment-button",
      `Proceed to Pay ${formatPrice(breakdown.total)}`
    );

    proceedButton.type = "button";

    const cancelButton = createElement(
      "button",
      "cancel-payment-button",
      "Cancel"
    );

    cancelButton.type = "button";

    cancelButton.addEventListener("click", () => {
      panel.remove();

      button.disabled = false;
      button.textContent = originalText;
    });

    proceedButton.addEventListener("click", () => {
      // Paystack URL was generated using the
      // backend-calculated total.
      proceedButton.disabled = true;
      proceedButton.textContent =
        "Redirecting to Paystack...";

      cancelButton.disabled = true;

      window.location.href = result.checkout_url;
    });

    panel.append(
      heading,
      productRow,
      deliveryRow,
      serviceRow,
      divider,
      totalRow,
      note,
      proceedButton,
      cancelButton
    );

    // Show the payment summary beneath this order.
    card.appendChild(panel);

    panel.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });

  } catch (error) {
    console.error(
      "DOMKINGS payment initialization error:",
      error
    );

    alert(
      error.message ||
      "Unable to prepare payment."
    );

  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}


  /* =========================
     HELPERS
  ========================= */

  function formatPrice(price) {
    const amount = Number(price);

    if (!Number.isFinite(amount)) {
      return "₦0";
    }

    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 2
    }).format(amount);
  }

  function formatDate(dateValue) {
    if (!dateValue) {
      return "Date unavailable";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function normalizeStatus(status) {
    return String(status || "pending")
      .trim()
      .toLowerCase();
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = String(text);
    }

    return element;
  }

  /* =========================
     UI STATES
  ========================= */

  function showInitialLoading() {
    ordersLoading.hidden = true;
    ordersError.hidden = true;
    ordersEmpty.hidden = true;
    ordersSection.hidden = true;

    ordersLoading.hidden = false;
  }

  function showError(message) {
    ordersLoading.hidden = true;
    ordersError.hidden = false;

    errorText.textContent =
      message || "Something went wrong. Please try again.";

    if (totalOrdersLoaded === 0) {
      ordersSection.hidden = true;
    }
  }

  function showEmpty() {
    ordersLoading.hidden = true;
    ordersError.hidden = true;
    ordersEmpty.hidden = false;
    ordersSection.hidden = true;
  }

  function updateOrderCount() {
    orderCount.textContent =
      `${totalOrdersLoaded} ${totalOrdersLoaded === 1 ? "order" : "orders"}`;
  }

  function updatePaginationUI() {
    loadMoreArea.hidden = !hasMoreOrders;
    allOrdersLoaded.hidden =
      hasMoreOrders || totalOrdersLoaded === 0;

    updateOrderCount();
  }

    /* =========================
     CREATE ORDER CARD
  ========================= */

  function createOrderCard(order) {
    const card = createElement("article", "order-card");

    const top = createElement("div", "order-top");

    const orderMeta = createElement("div", "order-meta");

    const reference = createElement(
      "p",
      "order-reference",
      `Order #${order.id ?? "N/A"}`
    );

    const date = createElement(
      "p",
      "order-date",
      formatDate(order.created_at)
    );

    orderMeta.append(reference, date);

    const status = normalizeStatus(order.status);

    const statusBadge = createElement(
      "span",
      `order-status status-${status}`,
      status
    );

    top.append(orderMeta, statusBadge);

    /* PRODUCT */

    const product = createElement("div", "order-product");

    const image = document.createElement("img");

    image.className = "order-product-image";
    image.alt = order.product_name || "Ordered product";
    image.loading = "lazy";
    image.src = order.product_image || "";

    image.addEventListener("error", () => {
      image.style.visibility = "hidden";
    });

    const productInfo = createElement(
      "div",
      "order-product-info"
    );

    const productName = createElement(
      "h3",
      "",
      order.product_name || "DOMKINGS Product"
    );

    const quantity = Number(order.quantity) || 1;

    const unitPrice = createElement(
      "p",
      "",
      `Unit price: ${formatPrice(order.unit_price)}`
    );

    const price = createElement(
      "div",
      "order-price",
      formatPrice(Number(order.unit_price) * quantity)
    );

    productInfo.append(
      productName,
      unitPrice,
      price
    );

    product.append(image, productInfo);

    /* BOTTOM */

    const bottom = createElement("div", "order-bottom");

    const quantityText = createElement(
      "span",
      "order-quantity",
      `Quantity: ${quantity}`
    );

    const total = createElement(
      "span",
      "order-total",
      `Total: ${formatPrice(Number(order.unit_price) * quantity)}`
    );

    bottom.append(quantityText, total);

    /* COMPLETE ORDER BUTTON */

    const actionArea = createElement(
      "div",
      "order-action-area"
    );

    const completeButton = createElement(
      "button",
      "complete-order-button",
      status === "completed"
        ? "Order Completed"
        : "Complete Order"
    );

    completeButton.type = "button";

    if (
      status === "completed" ||
      status === "cancelled"
    ) {
      completeButton.disabled = true;

      if (status === "completed") {
        completeButton.classList.add("completed-button");
      } else {
        completeButton.textContent = "Order Cancelled";
        completeButton.classList.add("cancelled-button");
      }
    } else {
      completeButton.addEventListener("click", () => {
        completeOrder(order, completeButton);
      });
    }

    actionArea.appendChild(completeButton);

    
/* DELIVERY LOCATION */

const locationCard = createElement(
  "div",
  "delivery-location-section"
);

const locationHeading = createElement(
  "h4",
  "",
  "📍 Delivery Location"
);

const locationDescription = createElement(
  "p",
  "",
  "Where should this order be delivered?"
);

const locationInput = document.createElement("textarea");

locationInput.className = "delivery-location-input";
locationInput.rows = 2;
locationInput.placeholder = "Enter delivery address";

locationInput.value =
  order.delivery_location ||
  "Shop12 Oseni Plaza beside New Age Plaza, Alaba International Market, Ojo-Lagos";

const locationButton = createElement(
  "button",
  "set-delivery-location",
  "Set Location"
);

locationButton.type = "button";

const locationMessage = createElement(
  "p",
  "location-message",
  "Default location selected."
);

locationButton.addEventListener("click", async () => {
  const accountId = getAccountId();

  const location = locationInput.value.trim();

  if (!accountId) {
    alert("Please sign in to continue.");
    return;
  }

  if (location.length < 5) {
    locationMessage.textContent =
      "Please enter a valid delivery address.";

    locationMessage.className =
      "location-message error";

    return;
  }

  const originalText = locationButton.textContent;

  locationButton.disabled = true;
  locationButton.textContent = "Sending...";

  locationMessage.textContent =
    "Sending location to server...";

  locationMessage.className = "location-message";

  try {
    const response = await fetch(
      `${API_URL.replace(/\/$/, "")}/domkings`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "set_delivery_location",
          account_id: accountId,
          order_id: order.id,
          delivery_location: location
        })
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Unable to set delivery location."
      );
    }

    order.delivery_location =
      result.delivery_location || location;

    locationMessage.textContent =
      result.message || "Delivery location updated.";

    locationMessage.className =
      "location-message success";

  } catch (error) {
    console.error("Delivery location error:", error);

    locationMessage.textContent = error.message;

    locationMessage.className =
      "location-message error";

  } finally {
    locationButton.disabled = false;
    locationButton.textContent = originalText;
  }
});

locationCard.append(
  locationHeading,
  locationDescription,
  locationInput,
  locationButton,
  locationMessage
);


    card.append(
  top,
  product,
  bottom,
  actionArea,
  locationCard
);

    return card;
  }

  /* =========================
     RENDER ORDERS
  ========================= */

  function renderOrders(orders) {
    if (!Array.isArray(orders)) {
      return;
    }

    const fragment = document.createDocumentFragment();

    orders.forEach(order => {
      if (!order || typeof order !== "object") {
        return;
      }

      fragment.appendChild(createOrderCard(order));
      totalOrdersLoaded++;
    });

    ordersList.appendChild(fragment);

    ordersSection.hidden = totalOrdersLoaded === 0;

    updatePaginationUI();
  }

  /* =========================
     LOAD ORDERS
  ========================= */

  async function loadOrders(options = {}) {
    if (isLoading) {
      return;
    }

    const reset = options.reset === true;

    if (!API_URL) {
      showError("API configuration is missing.");
      return;
    }

    const accountId = getAccountId();

    if (!accountId) {
      showError("Please sign in to view your orders.");
      return;
    }

    if (reset) {
      currentPage = 1;
      hasMoreOrders = false;
      totalOrdersLoaded = 0;

      ordersList.replaceChildren();

      ordersError.hidden = true;
      ordersEmpty.hidden = true;
      ordersSection.hidden = true;

      showInitialLoading();
    }

    isLoading = true;

    if (!reset) {
      loadMoreButton.disabled = true;
      loadMoreText.textContent = "Loading...";
      loadMoreSpinner.hidden = false;
    }

    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, "")}/domkings`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            action: "retrieve_orders",
            account_id: accountId,
            page: currentPage,
            limit: ORDERS_PER_PAGE
          })
        }
      );

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error("The server returned an invalid response.");
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to retrieve your orders."
        );
      }

      const orders = Array.isArray(result.orders)
        ? result.orders
        : [];

      if (reset && orders.length === 0) {
        showEmpty();

        hasMoreOrders = false;
        updatePaginationUI();

        return;
      }

      renderOrders(orders);

      /*
        Expected backend response:

        pagination: {
          page: 1,
          limit: 20,
          has_more: true
        }
      */

      hasMoreOrders =
        result.pagination?.has_more === true;

      if (orders.length === 0) {
        hasMoreOrders = false;
      }

      if (hasMoreOrders) {
        currentPage++;
      }

      updatePaginationUI();

      if (totalOrdersLoaded === 0) {
        showEmpty();
      } else {
        ordersLoading.hidden = true;
        ordersError.hidden = true;
        ordersEmpty.hidden = true;
        ordersSection.hidden = false;
      }

    } catch (error) {
      console.error("DOMKINGS orders error:", error);

      if (reset || totalOrdersLoaded === 0) {
        showError(error.message);
      } else {
        /*
          Keep previously loaded orders visible
          if loading another page fails.
        */

        showError(error.message);
        ordersSection.hidden = false;
      }

    } finally {
      isLoading = false;

      loadMoreButton.disabled = false;
      loadMoreText.textContent = "See More Orders";
      loadMoreSpinner.hidden = true;

      updatePaginationUI();
    }
  }

  /* =========================
     EVENTS
  ========================= */

  loadMoreButton.addEventListener("click", () => {
    if (!isLoading && hasMoreOrders) {
      loadOrders();
    }
  });

  refreshButton.addEventListener("click", () => {
    loadOrders({ reset: true });
  });

  retryButton.addEventListener("click", () => {
    loadOrders({
      reset: totalOrdersLoaded === 0
    });
  });


  /* =========================
     INITIAL LOAD
  ========================= */

  loadOrders({
    reset: true
  });

});