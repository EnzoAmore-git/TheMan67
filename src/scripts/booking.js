export function initBooking(copy = {}) {
  const dialog = document.querySelector("#booking");
  if (!dialog?.showModal) return;
  const heading = document.querySelector("#booking-title");
  const summary = dialog.querySelector("[data-booking-service]");
  const description = dialog.querySelector("[data-booking-description]");
  const channels = dialog.querySelector("[data-booking-channels]");
  const contact = document.querySelector("#contact");
  if (!contact) return;
  const telegram = contact.querySelector(
    '.contact-actions a[href^="https://t.me/"]',
  );
  const max = contact.querySelector(
    '.contact-actions a[href^="https://max.ru/"]',
  );
  const phone = contact.querySelector(".contact-phone");
  if (!telegram || !max || !phone) return;
  let opener;

  const destinations = [
    [telegram, "Telegram"],
    [max, "MAX"],
    [phone, "Позвонить"],
  ].map(([source, label]) => {
    const link = source.cloneNode(false);
    link.className = "booking-channel";
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(label, arrow);
    channels.append(link);
    return link;
  });

  document.querySelectorAll(".service-row, [data-booking]").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.setAttribute("aria-controls", "booking");
    const name = link.querySelector(".service-name")?.textContent.trim();
    const cost = link.querySelector(".service-price")?.textContent.trim();
    if (name) link.setAttribute("aria-label", `Записаться: ${name}, ${cost}`);
    link.addEventListener("click", (event) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      opener = link;
      const question = link.dataset.booking === "question";
      if (heading) heading.textContent = question ? "Задать вопрос" : "Записаться";
      const service = link.querySelector(".service-name")?.textContent.trim();
      const price = link.querySelector(".service-price")?.textContent.trim();
      const telegramUrl = new URL(telegram.href);
      if (service)
        telegramUrl.searchParams.set(
          "text",
          `Здравствуйте! Хочу записаться на услугу «${service}» (${price}). Подскажите свободное время.`,
        );
      destinations[0].href = telegramUrl.href;
      summary.hidden = !service;
      summary.textContent = service ? `${service} · ${price}` : "";
      description.textContent = question
        ? (copy.question ?? "Можно написать в мессенджер или позвонить.")
        : service
        ? (copy.selected ?? "Услуга и цена добавлены в сообщение Telegram. В MAX или по телефону назови их мастеру. Дождись подтверждения времени.")
        : (copy.general ?? "Выбери мессенджер или позвони. Время визита подтвердит Виктория.");
      dialog.showModal();
      document.body.classList.add("locked");
    });
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    document.body.classList.remove("locked");
    opener?.focus({ preventScroll: true });
  });
}
