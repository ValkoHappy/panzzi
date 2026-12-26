(function () {
  document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("lead-form");
    const modal = document.getElementById("project-request");
    const dialog = modal && modal.querySelector(".lead-modal-dialog");
    const contact = document.getElementById("lead-contact");
    const success = document.getElementById("lead-success");
    const successReference = document.getElementById("lead-reference");
    const error = document.getElementById("lead-error");
    const reset = document.getElementById("lead-reset");
    const openers = document.querySelectorAll(
      '[data-open-lead-modal], a[href="#project-request"]',
    );
    let lastTrigger = null;
    let busy = false;

    if (!form || !modal || !dialog || !contact || !success || !error) return;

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
      document.querySelectorAll("[data-translate-placeholder]").forEach(function (element) {
        const key = element.getAttribute("data-translate-placeholder");
        if (key && dictionaryValue[key]) element.setAttribute("placeholder", dictionaryValue[key]);
      });
      updateContactPlaceholder();
    }

    function updateContactPlaceholder() {
      const method = form.querySelector('input[name="contact_method"]:checked')?.value || "whatsapp";
      contact.placeholder = text(
        "lead-contact-placeholder-" + method,
        method === "email" ? "name@company.com" : method === "telegram" ? "@username" : "+86 ...",
      );
      contact.type = method === "email" ? "email" : "text";
      contact.autocomplete = method === "email" ? "email" : method === "whatsapp" ? "tel" : "off";
      contact.setAttribute("aria-label", text("lead-contact-label", "Contact"));
    }

    function setError(message) {
      error.textContent = message;
      error.hidden = !message;
    }

    function openModal(trigger) {
      lastTrigger = trigger || document.activeElement;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("lead-modal-open");
      window.setTimeout(function () {
        form.querySelector('input[name="name"]')?.focus({ preventScroll: true });
      }, 30);
    }

    function resetFormState() {
      form.reset();
      form.hidden = false;
      success.hidden = true;
      setError("");
      const submit = form.querySelector(".lead-submit");
      if (submit) submit.disabled = false;
      updateContactPlaceholder();
    }

    function closeModal() {
      if (busy) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lead-modal-open");
      window.setTimeout(resetFormState, 220);
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus({ preventScroll: true });
      }
    }

    function requestKey() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
      return "panzzi-" + Date.now() + "-" + Math.random().toString(16).slice(2);
    }

    function contactValue(method, value) {
      const clean = value.trim();
      if (method === "email") return { email: clean };
      return { phone: clean };
    }

    form.querySelectorAll('input[name="contact_method"]').forEach(function (input) {
      input.addEventListener("change", updateContactPlaceholder);
    });

    openers.forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        openModal(button);
      });
    });

    modal.querySelectorAll("[data-close-lead-modal]").forEach(function (button) {
      button.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", function (event) {
      if (!modal.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(dialog.querySelectorAll("button, input, select, textarea, [href]")).filter(function (node) {
        return !node.disabled && node.offsetParent !== null;
      });
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (busy) return;
      setError("");
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const values = new FormData(form);
      const method = String(values.get("contact_method") || "whatsapp");
      const value = String(values.get("contact") || "").trim();
      if (!value) {
        setError(text("lead-error", "Enter your contact details."));
        contact.focus();
        return;
      }
      if (String(values.get("website") || "").trim()) return;

      const submit = form.querySelector(".lead-submit");
      busy = true;
      if (submit) submit.disabled = true;
      try {
        const selected = form.querySelector('select[name="project_type"] option:checked');
        const lang = locale();
        const payload = {
          consent: true,
          site: "PANZZI",
          key: requestKey(),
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
            ...contactValue(method, value),
          },
        };
        const endpoint =
          document.querySelector('meta[name="enquiry-endpoint"]')?.getAttribute("content") ||
          window.PANZZI_ENQUIRY_ENDPOINT ||
          "/enquiry";
        const body = new FormData();
        body.set("payload", JSON.stringify(payload));
        const response = await fetch(endpoint, { method: "POST", body });
        const result = await response.json().catch(function () { return {}; });
        if (!response.ok || !result.number) throw new Error(String(response.status));
        form.hidden = true;
        successReference.textContent = result.number;
        success.hidden = false;
        success.focus({ preventScroll: true });
      } catch (requestError) {
        setError(
          requestError instanceof Error && requestError.message === "429"
            ? text("lead-rate-limit", "Please wait a moment and try again.")
            : text("lead-error", "The enquiry could not be sent. Please try again."),
        );
      } finally {
        busy = false;
        if (submit) submit.disabled = false;
      }
    });

    reset?.addEventListener("click", function () {
      resetFormState();
      form.querySelector('input[name="name"]')?.focus({ preventScroll: true });
    });

    updateTextualFields();
    const languageObserver = new MutationObserver(updateTextualFields);
    languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    if (window.location.hash === "#project-request") openModal(null);
  });
})();
