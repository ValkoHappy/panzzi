(function () {
  document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("lead-form");
    const modal = document.getElementById("project-request");
    const contact = document.getElementById("lead-contact");
    const success = document.getElementById("lead-success");
    const successReference = document.getElementById("lead-reference");
    const error = document.getElementById("lead-error");
    const reset = document.getElementById("lead-reset");
    const openers = document.querySelectorAll(
      '[data-open-lead-modal], a[href="#project-request"]',
    );
    let key = "";
    let busy = false;

    if (!form || !modal || !contact || !success || !error) return;

    function locale() {
      return (document.documentElement.lang || "ru").slice(0, 2).toLowerCase();
    }

    function dictionary() {
      const all = typeof translations !== "undefined" ? translations : {};
      return all[locale()] || all.ru || {};
    }

    function text(key, fallback) {
      return dictionary()[key] || fallback;
    }

    function updateTextualFields() {
      const dictionaryValue = dictionary();
      document
        .querySelectorAll("[data-translate-placeholder]")
        .forEach(function (element) {
          const key = element.getAttribute("data-translate-placeholder");
          if (key && dictionaryValue[key])
            element.setAttribute("placeholder", dictionaryValue[key]);
        });
      updateContactPlaceholder();
    }

    function updateContactPlaceholder() {
      const method =
        form.querySelector('input[name="contact_method"]:checked')?.value ||
        "whatsapp";
      contact.placeholder = text(
        "lead-contact-placeholder-" + method,
        method === "email"
          ? "name@company.com"
          : method === "telegram"
            ? "@username"
            : "+86 ...",
      );
      contact.type =
        method === "email" ? "email" : method === "whatsapp" ? "tel" : "text";
      contact.removeAttribute("pattern");
      if (method === "whatsapp")
        contact.pattern = String.raw`(?=(?:[^0-9]*[0-9]){7,15}[^0-9]*$)[+0-9\s\(\)\-]+`;
      if (method === "email") contact.pattern = String.raw`.+@.+\..+`;
      contact.title = contact.placeholder;
      contact.autocomplete =
        method === "email" ? "email" : method === "whatsapp" ? "tel" : "off";
      contact.setAttribute("aria-label", text("lead-contact-label", "Contact"));
    }

    function setError(message) {
      error.textContent = message;
      error.hidden = !message;
    }

    const scrollPanel = modal.querySelector(".lead-capture-shell");

    function openModal() {
      if (modal.open) return;
      document.documentElement.classList.add("lead-modal-open");
      modal.showModal();
      scrollPanel.scrollTop = 0;
      if (!success.hidden) success.focus();
    }

    function resetFormState() {
      key = "";
      form.reset();
      scrollPanel.scrollTop = 0;
      form.hidden = false;
      success.hidden = true;
      setError("");
      updateContactPlaceholder();
    }

    function closeModal() {
      modal.close();
      document.documentElement.classList.remove("lead-modal-open");
      if (location.hash === "#project-request") {
        history.replaceState(
          history.state,
          "",
          location.pathname + location.search,
        );
      }
      if (!success.hidden) resetFormState();
    }

    function contactValue(method, value) {
      const clean = value.trim();
      if (method === "email") return { email: clean };
      return { phone: clean };
    }

    form
      .querySelectorAll('input[name="contact_method"]')
      .forEach(function (input) {
        input.addEventListener("change", updateContactPlaceholder);
      });

    openers.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        openModal();
      });
    });

    modal
      .querySelectorAll("[data-close-lead-modal]")
      .forEach(function (button) {
        button.addEventListener("click", closeModal);
      });

    modal.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeModal();
    });

    modal.addEventListener("click", function (event) {
      if (event.target !== modal) return;
      const bounds = modal.getBoundingClientRect();
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        closeModal();
    });

    form.addEventListener("input", function () {
      key = "";
      setError("");
    });

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (busy) return;
      setError("");
      for (const field of form.querySelectorAll(
        "[required]:is(input:not([type=checkbox]), textarea)",
      )) {
        field.value = field.value.trim();
      }
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const values = new FormData(form);
      const method = String(values.get("contact_method") || "whatsapp");
      const value = String(values.get("contact") || "").trim();
      if (String(values.get("website") || "").trim()) return;

      busy = true;
      for (const field of form.elements) field.disabled = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const selected = form.querySelector(
          'select[name="project_type"] option:checked',
        );
        const lang = locale();
        const payload = {
          consent: true,
          site: "PANZZI",
          key: (key ||= crypto.randomUUID()),
          scenario: "A",
          lang: lang === "ru" ? "ru" : "en",
          existing: false,
          quick: false,
          source: "/" + (lang || "ru") + "/contacts",
          service: selected?.value === "china" ? "general" : "procurement",
          values: {
            name: String(values.get("name") || "").trim(),
            company: String(values.get("company") || "").trim(),
            country: String(values.get("country") || "").trim(),
            category: selected?.textContent?.trim() || "",
            detail: String(values.get("detail") || "").trim(),
            comment:
              method === "telegram"
                ? "Telegram"
                : method === "whatsapp"
                  ? "WhatsApp"
                  : "Email",
            ...contactValue(method, value),
          },
        };
        const endpoint =
          document
            .querySelector('meta[name="enquiry-endpoint"]')
            ?.getAttribute("content") ||
          window.PANZZI_ENQUIRY_ENDPOINT ||
          "/enquiry";
        const body = new FormData();
        body.set("payload", JSON.stringify(payload));
        const response = await fetch(endpoint, {
          method: "POST",
          body,
          signal: controller.signal,
        });
        const result = await response.json().catch(function () {
          return {};
        });
        if (!response.ok || !result.number)
          throw new Error(String(response.status));
        form.hidden = true;
        successReference.textContent = result.number;
        success.hidden = false;
        scrollPanel.scrollTop = 0;
        if (modal.open) success.focus({ preventScroll: true });
      } catch (requestError) {
        setError(
          requestError instanceof Error && requestError.message === "429"
            ? text("lead-rate-limit", "Please wait a moment and try again.")
            : text(
                "lead-error",
                "The enquiry could not be sent. Please try again.",
              ),
        );
      } finally {
        busy = false;
        clearTimeout(timeout);
        for (const field of form.elements) field.disabled = false;
      }
    });

    reset?.addEventListener("click", function () {
      resetFormState();
      form.querySelector('input[name="name"]')?.focus({ preventScroll: true });
    });

    if (
      location.hash === "#project-request" &&
      new URLSearchParams(location.search).get("type") === "china"
    ) {
      form.elements.project_type.value = "china";
      const url = new URL(location.href);
      url.searchParams.delete("type");
      history.replaceState(history.state, "", url);
    }
    updateTextualFields();
    document.addEventListener("panzzi:languagechange", updateTextualFields);
    function syncHash() {
      if (location.hash === "#project-request") openModal();
      else if (modal.open) closeModal();
    }
    window.addEventListener("hashchange", syncHash);
    syncHash();
  });
})();
