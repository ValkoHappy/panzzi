(() => {
  const topics = {
    contacts: { title: "lead-open", source: "contacts" },
    about: { title: "contact-us", source: "about" },
    project: { title: "cta-button", source: "project" },
    meeting: { title: "office-appointment", source: "clients/meeting" },
    china: { title: "china-entry-cta", source: "china-entry" },
  };
  const openers = document.querySelectorAll("[data-open-lead-modal]");
  if (!openers.length) return;

  // Insert the shared markup before the site's DOMContentLoaded translation pass.
  const modal = document.createElement("dialog");
  modal.id = "project-request";
  modal.className = "lead-modal";
  modal.setAttribute("aria-labelledby", "lead-modal-title");
  modal.innerHTML = `
    <button type="button" class="lead-modal-close" data-translate-aria-label="lead-close" aria-label="Закрыть форму">×</button>
    <div class="lead-capture-shell">
      <header class="lead-capture-intro">
        <span class="lead-eyebrow">PANZZi</span>
        <h2 id="lead-modal-title"></h2>
      </header>
      <div class="lead-form-panel">
        <form id="lead-form" class="lead-form" method="post" novalidate>
          <label class="lead-field">
            <span data-translate="lead-contact-label">Как с вами связаться?</span>
            <input id="lead-contact" name="contact" type="text" required autofocus maxlength="250"
              autocomplete="on" autocapitalize="off" spellcheck="false" aria-describedby="lead-error" />
          </label>
          <details class="lead-note">
            <summary>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg>
              <span data-translate="lead-detail">Добавить комментарий</span>
            </summary>
            <textarea name="detail" maxlength="3500" rows="3" data-translate-aria-label="lead-detail" aria-label="Комментарий"></textarea>
          </details>
          <label class="lead-honeypot" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off" /></label>
          <label class="lead-consent"><input name="consent" type="checkbox" required /><span data-translate="lead-consent">Согласен на обработку персональных данных</span></label>
          <p class="lead-form-error" id="lead-error" role="alert" hidden></p>
          <button type="submit" class="lead-submit"><span data-translate="lead-submit">Отправить заявку</span><i class="fas fa-arrow-right" aria-hidden="true"></i></button>
        </form>
        <div class="lead-success" id="lead-success" role="status" tabindex="-1" hidden>
          <h3 data-translate="lead-success-title">Заявка принята</h3>
          <p data-translate="lead-success-text">Мы свяжемся с вами по указанному контакту.</p>
          <p><span data-translate="lead-reference">Номер заявки</span> <strong id="lead-reference"></strong></p>
          <button type="button" class="lead-new" id="lead-reset" data-translate="lead-new">Новая заявка</button>
        </div>
      </div>
    </div>`;
  document.body.append(modal);

  const form = modal.querySelector("form");
  const contact = form.elements.contact;
  const note = form.querySelector("details");
  const success = modal.querySelector("#lead-success");
  const error = modal.querySelector("#lead-error");
  const panel = modal.querySelector(".lead-capture-shell");
  const heading = modal.querySelector("h2");
  const pageTopic = document.querySelector('[data-open-lead-modal="contacts"]')
    ? "contacts"
    : openers[0].dataset.openLeadModal;
  let topic = pageTopic;
  let key = "";
  let busy = false;

  function locale() {
    return document.documentElement.lang.slice(0, 2).toLowerCase();
  }

  function text(id) {
    return translations[locale()]?.[id] || translations.ru[id];
  }

  function updateCopy() {
    heading.textContent = text(topics[topic].title);
    contact.placeholder = text("lead-placeholder");
    form.elements.detail.placeholder = text("lead-detail-placeholder");
  }

  function setError(message = "") {
    error.textContent = message;
    error.hidden = !message;
  }

  function reset() {
    key = "";
    form.reset();
    modal.querySelector("#lead-reference").textContent = "";
    note.open = false;
    contact.removeAttribute("aria-invalid");
    form.hidden = false;
    success.hidden = true;
    panel.scrollTop = 0;
    setError();
  }

  function open(nextTopic) {
    if (modal.open) return;
    if (!busy && success.hidden) topic = nextTopic;
    updateCopy();
    document.documentElement.classList.add("lead-modal-open");
    modal.showModal();
    panel.scrollTop = 0;
    if (!success.hidden) success.focus();
  }

  function close() {
    modal.close();
    document.documentElement.classList.remove("lead-modal-open");
    if (location.hash === "#project-request") {
      const url = new URL(location.href);
      url.hash = "";
      if (url.searchParams.get("type") === "china")
        url.searchParams.delete("type");
      history.replaceState(history.state, "", url);
    }
    if (!success.hidden) reset();
  }

  for (const opener of openers) {
    opener.addEventListener("click", (event) => {
      event.preventDefault();
      open(opener.dataset.openLeadModal);
    });
  }
  modal.querySelector(".lead-modal-close").addEventListener("click", close);
  modal.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  modal.addEventListener("click", (event) => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      close();
  });
  modal.querySelector("#lead-reset").addEventListener("click", () => {
    reset();
    contact.focus({ preventScroll: true });
  });

  // Match JINYAO's quick enquiry contact formats (src/forms.ts).
  function parseContact(value) {
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return { email: value };
    if (/^(?:@|(?:https?:\/\/)?t\.me\/)[a-z0-9_]{3,32}$/i.test(value))
      return { phone: value, comment: "Telegram" };
    if (
      /^\+?[\d\s().-]+$/.test(value) &&
      /^\d{7,15}$/.test(value.replace(/\D/g, ""))
    )
      return { phone: value };
    return null;
  }

  form.addEventListener("input", () => {
    key = "";
    contact.removeAttribute("aria-invalid");
    setError();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy || form.elements.website.value.trim()) return;
    const channel = parseContact(contact.value.trim());
    if (!channel) {
      contact.setAttribute("aria-invalid", "true");
      setError(text("lead-invalid"));
      contact.focus();
      return;
    }
    if (!form.reportValidity()) return;
    setError();
    const lang = locale();
    const context = topics[topic];
    const payload = {
      consent: true,
      site: "PANZZI",
      key: (key ||= crypto.randomUUID()),
      scenario: "A",
      lang: lang === "ru" ? "ru" : "en",
      existing: false,
      quick: true,
      source: "/" + lang + "/" + context.source,
      service: topic === "project" ? "procurement" : "general",
      values: {
        ...channel,
        category: text(context.title),
        detail: form.elements.detail.value.trim(),
      },
    };
    busy = true;
    for (const field of form.elements) field.disabled = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const endpoint =
        document.querySelector('meta[name="enquiry-endpoint"]')?.content ||
        window.PANZZI_ENQUIRY_ENDPOINT ||
        "/enquiry";
      const body = new FormData();
      body.set("payload", JSON.stringify(payload));
      const response = await fetch(endpoint, {
        method: "POST",
        body,
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.number)
        throw new Error(String(response.status));
      form.hidden = true;
      modal.querySelector("#lead-reference").textContent = result.number;
      success.hidden = false;
      panel.scrollTop = 0;
      if (modal.open) success.focus({ preventScroll: true });
    } catch (reason) {
      setError(
        text(reason.message === "429" ? "lead-rate-limit" : "lead-error"),
      );
    } finally {
      clearTimeout(timer);
      busy = false;
      for (const field of form.elements) field.disabled = false;
    }
  });

  function syncHash() {
    if (location.hash === "#project-request") {
      const legacyChina =
        new URLSearchParams(location.search).get("type") === "china";
      open(legacyChina ? "china" : pageTopic);
    } else if (modal.open) close();
  }
  document.addEventListener("panzzi:languagechange", updateCopy);
  window.addEventListener("hashchange", syncHash);
  document.addEventListener("DOMContentLoaded", syncHash);
})();
