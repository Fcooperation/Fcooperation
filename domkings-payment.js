/* DOMKINGS ENTERPRISE
   Paystack payment verification.
*/

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  /* =========================
     CONFIGURATION
  ========================= */

  const API_URL = window.CONFIG?.API_URL;

  /* =========================
     ELEMENTS
  ========================= */

  const paymentIcon =
    document.getElementById("payment-icon");

  const paymentLoader =
    document.getElementById("payment-loader");

  const paymentTitle =
    document.getElementById("payment-title");

  const paymentMessage =
    document.getElementById("payment-message");

  const paymentDetails =
    document.getElementById("payment-details");

  const paymentReference =
    document.getElementById("payment-reference");

  const paymentStatus =
    document.getElementById("payment-status");

  const orderId =
    document.getElementById("order-id");

  const orderIdRow =
    document.getElementById("order-id-row");

  const paymentActions =
    document.getElementById("payment-actions");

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

      return storedAccount
        ? JSON.parse(storedAccount)
        : null;

    } catch (error) {
      console.error("Account parsing error:", error);
      return null;
    }
  }

  function getAccountId() {
    const account = getAccount();

    if (
      !account ||
      account.id === undefined ||
      account.id === null
    ) {
      return null;
    }

    return String(account.id).trim() || null;
  }

  /* =========================
     PAYMENT UI
  ========================= */

  function showVerifying() {
    paymentIcon.className = "payment-icon loading";

    paymentLoader.hidden = false;

    paymentTitle.textContent =
      "Verifying Payment";

    paymentMessage.textContent =
      "Please wait while we confirm your payment with Paystack.";

    paymentDetails.hidden = true;
    paymentActions.hidden = true;
  }

  function showSuccess(result, reference) {
    paymentIcon.className = "payment-icon success";

    paymentLoader.hidden = true;

    paymentTitle.textContent =
      "Payment Successful!";

    paymentMessage.textContent =
      result.message ||
      "Your payment has been verified successfully. Your order is now confirmed.";

    paymentReference.textContent = reference;
    paymentStatus.textContent = "Paid";

    if (result.order_id !== undefined) {
      orderId.textContent = `#${result.order_id}`;
      orderIdRow.hidden = false;
    }

    paymentDetails.hidden = false;
    paymentActions.hidden = false;
  }

  function showFailure(message, reference = "") {
    paymentIcon.className = "payment-icon failed";

    paymentLoader.hidden = true;

    paymentTitle.textContent =
      "Payment Not Successful";

    paymentMessage.textContent =
      message ||
      "We could not confirm this payment. If money was deducted, please contact support before trying again.";

    paymentReference.textContent =
      reference || "Unavailable";

    paymentStatus.textContent = "Not confirmed";

    paymentDetails.hidden = false;
    paymentActions.hidden = false;
  }

  /* =========================
     VERIFY PAYMENT
  ========================= */

  async function verifyPayment() {
    showVerifying();

    const accountId = getAccountId();

    const params = new URLSearchParams(
      window.location.search
    );

    // Paystack may return either reference or trxref.
    const reference =
      params.get("reference") ||
      params.get("trxref");

    if (!API_URL) {
      showFailure("API configuration is missing.", reference);
      return;
    }

    if (!accountId) {
      showFailure(
        "Please sign in to your account before verifying this payment.",
        reference
      );
      return;
    }

    if (!reference) {
      showFailure(
        "No payment reference was found. Please check your orders."
      );
      return;
    }

    paymentReference.textContent = reference;

    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, "")}/domkings`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            action: "verify_order_payment",
            account_id: accountId,
            reference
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

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          "Payment could not be verified."
        );
      }

      if (result.payment_status !== "paid") {
        throw new Error(
          "The payment has not been confirmed."
        );
      }

      showSuccess(result, reference);

    } catch (error) {
      console.error(
        "DOMKINGS payment verification error:",
        error
      );

      showFailure(error.message, reference);
    }
  }

  /* =========================
     INITIALIZE
  ========================= */

  verifyPayment();

});