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
const masterStory = document.querySelector("[data-master-story]");
const masterFrame = masterStory.querySelector(".master-photo-media");
const masterNext = masterStory.querySelector(".photo-wipe-next");
const header = document.querySelector(".site-header");
const heroBooking = document.querySelector("[data-hero-booking]");
const mobileBooking = document.querySelector(".mobile-booking");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const pendingReveals = new Set(document.querySelectorAll("[data-scroll-reveal]"));
let revealsInitialized = false;

pictureAfter.hidden = false;
storyControls.hidden = false;
let manualPhoto = null;
let frame = 0;
const photoStories = [
  { figure: story, media: storyFrame, second: pictureAfter },
  { figure: masterStory, media: masterFrame, second: masterNext },
];

function syncAboutButtons(secondShown) {
  for (const [index, button] of photoButtons.entries()) {
    const pressed = String(index === Number(secondShown));
    if (button.getAttribute("aria-pressed") !== pressed) button.setAttribute("aria-pressed", pressed);
  }
}

function updateReveals(visibleTop, visibleBottom) {
  for (const block of pendingReveals) {
    const { top, bottom, height } = block.getBoundingClientRect();
    const visiblePixels = Math.min(bottom, visibleBottom) - Math.max(top, visibleTop);
    const threshold = Math.min(48, height / 3, (visibleBottom - visibleTop) / 4);

    if (reduceMotion.matches || bottom <= visibleTop || (!revealsInitialized && visiblePixels > 0)) {
      block.removeAttribute("data-scroll-reveal");
    } else if (visiblePixels > 0 && visiblePixels >= threshold) {
      block.dataset.scrollReveal = "shown";
    } else {
      if (!revealsInitialized) block.dataset.scrollReveal = "pending";
      continue;
    }

    pendingReveals.delete(block);
  }
  revealsInitialized = true;
}

function updateScrollEffects() {
  frame = 0;
  const viewportTop = window.visualViewport?.offsetTop ?? 0;
  const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
  const visibleTop = Math.max(viewportTop, header.getBoundingClientRect().bottom);
  const bookingBounds = mobileBooking.getBoundingClientRect();
  const visibleBottom = Math.min(viewportTop + viewportHeight, bookingBounds.height ? bookingBounds.top : Infinity);
  const visibleHeight = Math.max(0, visibleBottom - visibleTop);

  for (const { figure, media, second } of photoStories) {
    const bounds = media.getBoundingClientRect();
    const visiblePixels = Math.max(0, Math.min(bounds.bottom, visibleBottom) - Math.max(bounds.top, visibleTop));
    const requiredPixels = .8 * Math.min(bounds.height, visibleHeight);
    const alreadyShown = figure.hasAttribute("data-show-second");
    const manualSelection = figure === story ? manualPhoto : null;
    const showSecond = second.complete && second.naturalWidth > 0 && (
      manualSelection !== null
        ? manualSelection === 1
        : visiblePixels > 0 && (alreadyShown || visiblePixels >= requiredPixels)
    );
    figure.toggleAttribute("data-show-second", showSecond);
    if (figure === story) syncAboutButtons(showSecond);
  }

  if (visibleHeight > 0 && pendingReveals.size) updateReveals(visibleTop, visibleBottom);
}

function queueScrollEffects() {
  if (!frame) frame = requestAnimationFrame(updateScrollEffects);
}

for (const button of photoButtons) {
  button.addEventListener("click", () => {
    manualPhoto = Number(button.dataset.photo);
    queueScrollEffects();
  });
}
addEventListener("scroll", queueScrollEffects, { passive: true });
addEventListener("resize", queueScrollEffects);
window.visualViewport?.addEventListener("resize", queueScrollEffects);
window.visualViewport?.addEventListener("scroll", queueScrollEffects, { passive: true });
reduceMotion.addEventListener("change", queueScrollEffects);
document.addEventListener("focusin", (event) => {
  const block = event.target.closest("[data-scroll-reveal]");
  if (!block) return;
  block.removeAttribute("data-scroll-reveal");
  pendingReveals.delete(block);
});
for (const { second } of photoStories) second.addEventListener("load", queueScrollEffects);
queueScrollEffects();

function resetPortrait() {
  hero.style.removeProperty("--hero-x");
}

hero.addEventListener("pointermove", (event) => {
  if (reduceMotion.matches || !finePointer.matches || event.pointerType === "touch") return;
  const { left, width } = hero.getBoundingClientRect();
  const x = (event.clientX - left) / width - .5;
  hero.style.setProperty("--hero-x", `${x * 18}px`);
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
    queueScrollEffects();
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
