export default function initDogAnimation() {
  setTimeout(() => {
    const usernameInput = document.querySelector(".username");
    const passwordInput = document.querySelector(".password");
    const face = document.querySelector(".face");
    const tongue = document.querySelector(".tongue");
    const hands = document.querySelectorAll(".hand");

    if (!usernameInput || !passwordInput || !face || hands.length === 0)
      return;

    passwordInput.addEventListener("focus", () => {
      hands.forEach((hand) => hand.classList.add("hide"));
      tongue?.classList.remove("breath");
    });

    passwordInput.addEventListener("blur", () => {
      hands.forEach((hand) => hand.classList.remove("hide", "peek"));
      tongue?.classList.add("breath");
    });

    usernameInput.addEventListener("input", (event) => {
      const length = Math.min(event.target.value.length - 16, 19);
      face.style.setProperty("--rotate-head", `${-length}deg`);
    });
  }, 300);
}
