const cartCount = document.getElementById("cartCount");
const quickAddButtons = document.querySelectorAll(".quick-add");
const signupForm = document.getElementById("signupForm");
const signupMessage = document.getElementById("signupMessage");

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

signupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = new FormData(signupForm).get("email");
  signupMessage.textContent = `${email} is on the drop list.`;
  signupForm.reset();
});
