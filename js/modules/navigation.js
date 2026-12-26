export function initNavigation() {
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar?.classList.toggle("scrolled", window.scrollY > 50);
  });

  let currentSlide = 0;

  const slides = document.querySelectorAll(".hero-slide"),
    totalSlides = slides.length;

  if (slides.length > 0) {
    function changeSlide() {
      (slides[currentSlide].classList.remove("active"),
        (currentSlide = (currentSlide + 1) % totalSlides),
        slides[currentSlide].classList.add("active"),
        setTimeout(changeSlide, 5e3));
    }
    setTimeout(changeSlide, 5e3);
  }

  (document
    .querySelectorAll('a[href^="#"]:not([data-open-lead-modal])')
    .forEach((e) => {
      e.addEventListener("click", function (e) {
        (e.preventDefault(),
          this.getAttribute("href") !== "#" &&
            document
              .querySelector(this.getAttribute("href"))
              ?.scrollIntoView({ behavior: "smooth" }));
      });
    }),
    document.querySelector(".scroll-down")?.addEventListener("click", () => {
      window.scrollBy({ top: window.innerHeight - 100, behavior: "smooth" });
    }));
}
