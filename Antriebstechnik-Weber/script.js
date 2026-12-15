const menuButton = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");

if (menuButton && mainNav) {
  const setMenuOpen = (isOpen) => {
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Menü schließen" : "Menü öffnen");
    mainNav.classList.toggle("is-open", isOpen);
  };

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || menuButton.getAttribute("aria-expanded") !== "true") return;
    setMenuOpen(false);
    menuButton.focus();
  });

  document.addEventListener("pointerdown", (event) => {
    if (!mainNav.classList.contains("is-open") || !(event.target instanceof Node)) return;
    if (!mainNav.contains(event.target) && !menuButton.contains(event.target)) setMenuOpen(false);
  });
}

const yearElement = document.querySelector("#current-year");
if (yearElement) {
  yearElement.textContent = String(new Date().getFullYear());
}

async function copyTextToClipboard(value) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Fall back when clipboard permission or browser support is unavailable.
    }
  }

  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Clipboard copy failed");
}

const copyPhoneButtons = document.querySelectorAll("[data-copy-phone]");
copyPhoneButtons.forEach((button) => {
  const label = button.querySelector(".copy-phone-label");
  const initialLabel = label ? label.textContent : "";
  let resetTimer;

  button.addEventListener("click", async () => {
    const phoneNumber = button.dataset.copyPhone;
    try {
      await copyTextToClipboard(phoneNumber);
      button.classList.add("is-copied");
      button.dataset.copyState = "success";
      button.setAttribute("aria-label", "Telefonnummer kopiert");
      button.title = "Telefonnummer kopiert";
      if (label) label.textContent = "Kopiert";
    } catch {
      button.dataset.copyState = "error";
      button.setAttribute("aria-label", "Telefonnummer konnte nicht kopiert werden");
      button.title = "Kopieren nicht möglich";
      if (label) label.textContent = "Fehler";
    }

    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      button.classList.remove("is-copied");
      delete button.dataset.copyState;
      button.setAttribute("aria-label", "Telefonnummer kopieren");
      button.title = "Telefonnummer kopieren";
      if (label) label.textContent = initialLabel;
    }, 1800);
  });
});

const anfrageForm = document.querySelector("#anfrage-form");
if (anfrageForm) {
  const submitButton = anfrageForm.querySelector('button[type="submit"]');
  const status = document.querySelector("#form-status");
  const defaultButtonText = submitButton ? submitButton.innerHTML : "";

  anfrageForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!anfrageForm.reportValidity()) return;

    const formData = new FormData(anfrageForm);
    const accessKey = String(formData.get("access_key") || "").trim();
    if (!accessKey || accessKey === "YOUR_WEB3FORMS_ACCESS_KEY") {
      if (status) {
        status.textContent = "Das Anfrageformular ist noch nicht eingerichtet. Bitte kontaktieren Sie uns telefonisch.";
        status.classList.add("is-visible");
      }
      return;
    }

    const payload = Object.fromEntries(formData.entries());
    payload.subject = "Neue Anfrage über die Website";
    payload.from_name = "Antriebstechnik Weber Website";
    payload.replyto = String(formData.get("email") || "");

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Anfrage wird gesendet …";
    }
    if (status) {
      status.textContent = "Ihre Anfrage wird gesendet …";
      status.classList.add("is-visible");
    }

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      let result;
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          "Der E-Mail-Dienst hat keine gültige JSON-Antwort gesendet. Bitte prüfen Sie den API-Endpunkt und versuchen Sie es erneut."
        );
      }

      if (!response.ok || !result.success) {
        const apiMessage = typeof result.message === "string" ? result.message.toLowerCase() : "";
        if (/access key|api key|invalid key/.test(apiMessage)) {
          throw new Error("Der Web3Forms Access Key ist ungültig. Bitte prüfen Sie den Access Key.");
        }
        if (/email|recipient|activate|verify/.test(apiMessage)) {
          throw new Error("Web3Forms konnte die Empfängeradresse nicht bestätigen. Bitte prüfen Sie Ihr Web3Forms-Konto.");
        }
        throw new Error("Die Anfrage konnte nicht gesendet werden. Bitte prüfen Sie Ihre Angaben und versuchen Sie es erneut.");
      }

      if (status) {
        status.textContent = "Vielen Dank! Ihre Anfrage wurde erfolgreich gesendet. Wir melden uns bei Ihnen.";
      }
      anfrageForm.reset();
    } catch (error) {
      if (status) {
        status.textContent =
          error instanceof TypeError
            ? "Keine Verbindung zum E-Mail-Dienst. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut."
            : error instanceof Error
              ? error.message
              : "Beim Senden ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.";
      }
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = defaultButtonText;
      }
    }
  });
}

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
if (!motionPreference.matches && "IntersectionObserver" in window) {
  const revealTargets = document.querySelectorAll(
    ".section-heading, .trust-intro, .trust-stat, .trust-link, .shop-card, .service-card, .about-photo, .about-copy, .step, .contact-card, .faq-grid, .subpage-hero > .container, .subpage-cta-inner, .process-note-inner, .contact-page-grid, .anfrage-layout"
  );
  const groupIndexes = new Map();

  revealTargets.forEach((element) => {
    const group = element.parentElement;
    const index = groupIndexes.get(group) || 0;
    groupIndexes.set(group, index + 1);
    element.style.setProperty("--reveal-delay", `${(index % 3) * 90}ms`);
    element.classList.add("reveal-ready");
  });

  document.documentElement.classList.add("motion-ready");

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.02, rootMargin: "0px 0px -8px 0px" });

  revealTargets.forEach((element) => revealObserver.observe(element));

  let revealCheckScheduled = false;
  window.addEventListener("scroll", () => {
    if (revealCheckScheduled) return;
    revealCheckScheduled = true;
    window.requestAnimationFrame(() => {
      revealCheckScheduled = false;
      revealTargets.forEach((element) => {
        if (element.getBoundingClientRect().bottom < 0) {
          element.classList.add("is-visible");
          revealObserver.unobserve(element);
        }
      });
    });
  }, { passive: true });
}
