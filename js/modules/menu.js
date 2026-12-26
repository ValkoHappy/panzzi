const trigger = document.getElementById("burger-menu");
const menu = document.getElementById("nav-menu");
const overlay = document.getElementById("nav-overlay");
const compact = window.matchMedia("(max-width: 1280px)");

function setOpen(open) {
  trigger.classList.toggle("active", open);
  trigger.setAttribute("aria-expanded", String(open));
  menu.classList.toggle("active", open);
  menu.inert = compact.matches && !open;
  overlay.classList.toggle("active", open);
  document.body.classList.toggle("menu-open", open);
}

if (trigger && menu && overlay) {
  trigger.setAttribute("aria-controls", menu.id);
  setOpen(false);
  trigger.addEventListener("click", () => {
    const open = !menu.classList.contains("active");
    setOpen(open);
    if (open) {
      menu.scrollTop = 0;
      menu.querySelector(".nav-link")?.focus({ preventScroll: true });
    }
  });
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  overlay.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("active")) {
      setOpen(false);
      trigger.focus({ preventScroll: true });
    }
  });
  compact.addEventListener("change", () => setOpen(false));
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) setOpen(false);
  });
}
