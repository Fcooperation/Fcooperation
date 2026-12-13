const menuBtn = document.getElementById("menuBtn");
const dropdown = document.getElementById("menuDropdown");

menuBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const isOpen = dropdown.classList.toggle("show");
  menuBtn.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", (event) => {
  if (!menuBtn.contains(event.target) && !dropdown.contains(event.target)) {
    dropdown.classList.remove("show");
    menuBtn.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    dropdown.classList.remove("show");
    menuBtn.setAttribute("aria-expanded", "false");
  }
});

dropdown.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    dropdown.classList.remove("show");
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

document.querySelector(".footer-logo").addEventListener("click", (event) => {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
