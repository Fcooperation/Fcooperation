
/* DOMKINGS ENTERPRISE
   Admin product uploader
*/

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const form = document.getElementById("product-form");

  const productType = document.getElementById("product-type");
  const chargerTypeGroup = document.getElementById("charger-type-group");
  const chargerType = document.getElementById("charger-type");

  const imageInput = document.getElementById("product-image");
  const imagePreview = document.getElementById("image-preview");
  const previewImage = document.getElementById("preview-image");
  const removeImageButton = document.getElementById("remove-image");

  const message = document.getElementById("form-message");

  const submitButton = document.getElementById("submit-product");
  const submitText = document.getElementById("submit-text");
  const submitSpinner = document.getElementById("submit-spinner");

  let previewObjectUrl = null;

  /* =========================
     CHARGER CATEGORY
  ========================= */

  productType.addEventListener("change", () => {
    const isCharger = productType.value === "charger";

    chargerTypeGroup.hidden = !isCharger;
    chargerType.required = isCharger;

    if (!isCharger) {
      chargerType.value = "";
    }
  });

  /* =========================
     IMAGE PREVIEW
  ========================= */

  function clearImagePreview() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    previewImage.removeAttribute("src");
    imageInput.value = "";
    imagePreview.hidden = true;
  }

  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      showMessage("Please select a JPG, PNG or WEBP image.", "error");
      clearImagePreview();
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      showMessage("Image must not exceed 8MB.", "error");
      clearImagePreview();
      return;
    }

    hideMessage();

    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }

    previewObjectUrl = URL.createObjectURL(file);
    previewImage.src = previewObjectUrl;
    imagePreview.hidden = false;
  });

  removeImageButton.addEventListener("click", () => {
    clearImagePreview();
    hideMessage();
  });

  /* =========================
     MESSAGES
  ========================= */

  function showMessage(text, type) {
    message.textContent = text;
    message.className = `form-message ${type}`;
    message.hidden = false;
  }

  function hideMessage() {
    message.hidden = true;
    message.textContent = "";
    message.className = "form-message";
  }

  /* =========================
     SUBMIT STATE
  ========================= */

  function setSubmitting(isSubmitting) {
    submitButton.disabled = isSubmitting;

    submitText.textContent = isSubmitting
      ? "Uploading product..."
      : "Publish product";

    submitSpinner.hidden = !isSubmitting;
  }

  /* =========================
     SUBMIT PRODUCT
  ========================= */

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    hideMessage();

    const API_URL = window.CONFIG?.API_URL;

    if (!API_URL) {
      showMessage("Backend configuration is missing.", "error");
      return;
    }

    const image = imageInput.files[0];

    if (!image) {
      showMessage("Please select a product image.", "error");
      return;
    }

    if (
      productType.value === "charger" &&
      !chargerType.value
    ) {
      showMessage("Please select a charger category.", "error");
      return;
    }

    const formData = new FormData(form);

    // Backend action
    formData.set("action", "add_product");

    setSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL.replace(/\/$/, "")}/domkings`,
        {
          method: "POST",
          body: formData
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to publish product."
        );
      }

      showMessage(
        result.message || "Product published successfully!",
        "success"
      );

      form.reset();
      clearImagePreview();

      chargerTypeGroup.hidden = true;
      chargerType.required = false;

    } catch (error) {
      console.error("DOMKINGS ADMIN ERROR:", error);

      showMessage(
        error.message || "Something went wrong. Please try again.",
        "error"
      );

    } finally {
      setSubmitting(false);
    }
  });

});
