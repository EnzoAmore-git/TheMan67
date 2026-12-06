import { initAnalytics } from "./src/scripts/analytics.js";
import { initNavigation } from "./src/scripts/navigation.js";
import { initGallery } from "./src/scripts/gallery.js";
import { initBooking } from "./src/scripts/booking.js";

initNavigation();
initGallery();
initBooking({
  general: "Выберите, как вам удобнее связаться со мной.",
  selected: "В Telegram услуга уже будет в сообщении. Напишите мне, и я подскажу свободное время.",
  question: "Напишите мне в Telegram или MAX либо позвоните. Я помогу выбрать услугу.",
});

const hero = document.querySelector("[data-hero-frame]");
const story = document.querySelector("[data-photo-story]");
const storyFrame = story.querySelector(".about-photo-frame");
const storyControls = story.querySelector(".about-photo-controls");
const pictureAfter = story.querySelector(".about-image-next");
const photoButtons = [...story.querySelectorAll("[data-photo]")];
const heroBooking = document.querySelector("[data-hero-booking]");
const mobileBooking = document.querySelector(".mobile-booking");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

pictureAfter.hidden = false;
storyControls.hidden = false;
let manualPhoto = null;
let frame = 0;

function showPhoto(progress) {
  story.style.setProperty("--split", `${100 - progress * 100}%`);
  const selected = progress >= .5 ? 1 : 0;
  for (const [index, button] of photoButtons.entries()) {
    const pressed = String(index === selected);
    if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
  }
}

function updateStory() {
  frame = 0;
  if (manualPhoto !== null || reduceMotion.matches) {
    story.removeAttribute("data-scroll-active");
    story.style.removeProperty("--photo-depth");
    showPhoto(manualPhoto ?? 0);
    return;
  }
  const { top } = storyFrame.getBoundingClientRect();
  const height = window.innerHeight;
  const progress = Math.max(0, Math.min(1, (height * .85 - top) / (height * .48)));
  story.setAttribute("data-scroll-active", "");
  story.style.setProperty("--photo-depth", `${progress * 24 - 12}px`);
  showPhoto(progress);
}

function queueStory() {
  if (!frame) frame = requestAnimationFrame(updateStory);
}

for (const button of photoButtons) {
  button.addEventListener("click", () => {
    manualPhoto = Number(button.dataset.photo);
    queueStory();
  });
}
addEventListener("scroll", () => {
  if (!reduceMotion.matches) queueStory();
}, { passive: true });
addEventListener("resize", queueStory);
reduceMotion.addEventListener("change", queueStory);
queueStory();

function resetPortrait() {
  hero.style.removeProperty("--hero-x");
  hero.style.removeProperty("--hero-y");
}

hero.addEventListener("pointermove", (event) => {
  if (reduceMotion.matches || !finePointer.matches || event.pointerType === "touch") return;
  const { left, top, width, height } = hero.getBoundingClientRect();
  const x = (event.clientX - left) / width - .5;
  const y = (event.clientY - top) / height - .5;
  hero.style.setProperty("--hero-x", `${x * 34}px`);
  hero.style.setProperty("--hero-y", `${y * 30}px`);
}, { passive: true });
hero.addEventListener("pointerleave", resetPortrait);
reduceMotion.addEventListener("change", resetPortrait);
finePointer.addEventListener("change", resetPortrait);

for (const row of document.querySelectorAll(".service-row")) {
  const tooltip = document.createElement("span");
  tooltip.id = `${row.closest("li").id}-hint`;
  tooltip.className = "booking-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.textContent = "Выбрать способ записи";
  row.append(tooltip);
  row.setAttribute("aria-describedby", tooltip.id);
  const reset = () => row.removeAttribute("data-tip-dismissed");
  row.addEventListener("pointerleave", reset);
  row.addEventListener("blur", reset);
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
  for (const row of document.querySelectorAll(".service-row:hover, .service-row:focus")) {
    row.setAttribute("data-tip-dismissed", "");
  }
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    mobileBooking.hidden = entry.isIntersecting || entry.boundingClientRect.bottom > (entry.rootBounds?.top ?? 58);
  }, { rootMargin: "-58px 0px 0px" });
  observer.observe(heroBooking);

  const accents = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      accents.unobserve(entry.target);
    }
  });
  for (const accent of document.querySelectorAll("[data-scroll-accent]")) {
    accent.classList.add("scroll-accent-ready");
    accents.observe(accent);
  }
}

if ("requestIdleCallback" in window) requestIdleCallback(initAnalytics, { timeout: 4000 });
else setTimeout(initAnalytics, 2000);
