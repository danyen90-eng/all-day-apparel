document.documentElement.classList.add("js");

const cartCount = document.getElementById("cartCount");
const quickAddButtons = document.querySelectorAll(".quick-add");
const signupForm = document.getElementById("signupForm");
const signupMessage = document.getElementById("signupMessage");
const menuToggle = document.querySelector(".menu-toggle");
const mobileNav = document.getElementById("mobileNav");
const revealItems = document.querySelectorAll(".reveal");

let cartItems = 0;

quickAddButtons.forEach((button) => {
  button.addEventListener("click", () => {
    cartItems += 1;
    cartCount.textContent = cartItems;
    button.classList.add("is-added");
    button.textContent = "Added";

    window.setTimeout(() => {
      button.classList.remove("is-added");
      button.textContent = "Quick Add";
    }, 1200);
  });
});

if (menuToggle && mobileNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    mobileNav.hidden = isOpen;
  });

  mobileNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      mobileNav.hidden = true;
    });
  });
}

if (
  revealItems.length &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  "IntersectionObserver" in window
) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.14 }
  );

  revealItems.forEach((item, index) => {
    item.style.animationDelay = `${(index % 6) * 70}ms`;
    observer.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

if (signupForm && signupMessage) {
  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = new FormData(signupForm).get("email");
    signupMessage.textContent = `${email} is on the drop list.`;
    signupForm.reset();
  });
}
