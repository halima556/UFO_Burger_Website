/*
  Этот файл управляет интерактивностью страницы.
  Пользователь видит анимации, фильтрацию меню и живой статус форм.
  Пользователь может переключать категории меню, отправлять waitlist и investor-форму.
*/
// Ссылки на элементы страницы для логики и анимаций
const starLayer = document.getElementById("shooting-stars");
const scrollProgressBar = document.getElementById("scroll-progress");
const tabs = Array.from(document.querySelectorAll(".tab-btn"));
const menuItems = Array.from(document.querySelectorAll(".menu-item"));
const menuFeatures = Array.from(document.querySelectorAll(".menu-feature"));
const menuSection = document.getElementById("menu");
const revealItems = Array.from(document.querySelectorAll(".reveal-item"));
const navLinks = Array.from(document.querySelectorAll(".main-nav a"));
const sceneSections = Array.from(document.querySelectorAll("section[id]"));
const navToggle = document.getElementById("nav-toggle");
const navDrawer = document.getElementById("main-nav-drawer");
const navBackdrop = document.getElementById("nav-backdrop");
const crewForm = document.getElementById("crew-form");
const formStatus = document.getElementById("form-status");
const crewCount = document.getElementById("crew-count");
const investorModal = document.getElementById("investor-modal");
const openInvestorButtons = Array.from(document.querySelectorAll("[data-open-investor-modal]"));
const closeInvestorButtons = Array.from(document.querySelectorAll("[data-close-investor-modal]"));
const investorForm = document.getElementById("investor-form");
const investorFormStatus = document.getElementById("investor-form-status");
const investorPrimaryInput = document.getElementById("investor-name");
const crewNameInput = document.getElementById("name");
const backToTopButton = document.getElementById("back-to-top");
const heroVideo = document.querySelector(".hero-video");

// Ключ хранения и шаблон проверки email для waitlist
const WAITLIST_STORAGE_KEY = "ufoBurgerWaitlist";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
const prefersReducedData = Boolean(connection && connection.saveData);
const FORCE_PERFORMANCE_LITE = false;
const isLowEndDevice =
  (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4) ||
  (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 4);
const isPerformanceLite = FORCE_PERFORMANCE_LITE || prefersReducedMotion || prefersReducedData || isLowEndDevice;
const investorWhatsAppRaw = String(document.body.dataset.investorWhatsapp || "").trim();
const investorWhatsAppNumber = investorWhatsAppRaw.replace(/\D/g, "");
const leadTypeOptions = new Set(["Customer", "Investor", "Partner", "Other"]);

if (isPerformanceLite) {
  document.body.classList.add("performance-lite");
}

// Обновляет тонкую полоску прогресса скролла сверху
function updateScrollProgress() {
  if (!scrollProgressBar) {
    return;
  }

  const doc = document.documentElement;
  const scrollRange = Math.max(doc.scrollHeight - window.innerHeight, 1);
  const ratio = Math.max(0, Math.min(1, window.scrollY / scrollRange));
  scrollProgressBar.style.width = `${(ratio * 100).toFixed(2)}%`;

  if (backToTopButton) {
    const shouldShow = ratio > 0.3;
    backToTopButton.classList.toggle("is-visible", shouldShow);
  }
}

// Подсвечивает активный пункт навигации по id секции
function highlightNavLinkById(activeId) {
  if (!activeId) {
    return;
  }

  navLinks.forEach((link) => {
    const href = link.getAttribute("href") || "";
    const isCurrent = href === `#${activeId}`;
    link.classList.toggle("is-current", isCurrent);
    link.setAttribute("aria-current", isCurrent ? "true" : "false");
  });
}

// Ставит активный пункт меню по текущей секции на экране
function setupSectionTracking() {
  if (!navLinks.length || !sceneSections.length) {
    return;
  }

  const sectionsById = new Map();
  sceneSections.forEach((section) => {
    sectionsById.set(section.id, section);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length > 0) {
        highlightNavLinkById(visible[0].target.id);
      }
    },
    { threshold: [0.2, 0.45, 0.7], rootMargin: "-28% 0px -50% 0px" }
  );

  navLinks.forEach((link) => {
    const href = link.getAttribute("href") || "";
    const id = href.startsWith("#") ? href.slice(1) : "";
    const section = sectionsById.get(id);
    if (section) {
      observer.observe(section);
    }
  });

  const hashId = window.location.hash.replace("#", "");
  if (sectionsById.has(hashId)) {
    highlightNavLinkById(hashId);
  } else {
    highlightNavLinkById("legend");
  }
}

function openNavMenu() {
  if (!navToggle || !navDrawer || !navBackdrop) {
    return;
  }

  navDrawer.hidden = false;
  navBackdrop.hidden = false;
  navDrawer.removeAttribute("hidden");
  navBackdrop.removeAttribute("hidden");
  navDrawer.classList.add("is-open");
  navBackdrop.classList.add("is-open");
  navToggle.classList.add("is-open");
  navToggle.setAttribute("aria-expanded", "true");
  navToggle.setAttribute("aria-label", "Close main menu");
  document.body.classList.add("is-nav-open");
}

function closeNavMenu() {
  if (!navToggle || !navDrawer || !navBackdrop) {
    return;
  }

  navDrawer.hidden = true;
  navBackdrop.hidden = true;
  navDrawer.setAttribute("hidden", "");
  navBackdrop.setAttribute("hidden", "");
  navDrawer.classList.remove("is-open");
  navBackdrop.classList.remove("is-open");
  navToggle.classList.remove("is-open");
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.setAttribute("aria-label", "Open main menu");
  document.body.classList.remove("is-nav-open");
}

function setupNavDrawer() {
  if (!navToggle || !navDrawer || !navBackdrop) {
    return;
  }

  navToggle.addEventListener("click", () => {
    const isOpen = navToggle.classList.contains("is-open");
    if (isOpen) {
      closeNavMenu();
      return;
    }
    openNavMenu();
  });

  navBackdrop.addEventListener("click", closeNavMenu);
  navLinks.forEach((link) => link.addEventListener("click", closeNavMenu));
}

// Создает одну звездочку в случайной позиции
function spawnShootingStar() {
  if (!starLayer) {
    return;
  }

  const star = document.createElement("span");
  star.className = "shooting-star";
  star.style.left = `${Math.random() * 80 + 5}%`;
  star.style.top = `${Math.random() * 40 + 4}%`;
  starLayer.append(star);
  setTimeout(() => star.remove(), 1500);
}

if (!isPerformanceLite) {
  // Фоновая микро-анимация, если не отключено движение
  setInterval(spawnShootingStar, 2800);
  setTimeout(spawnShootingStar, 1200);
}

// Проверка: попала ли карточка в видимую область
function isCardInViewport(item) {
  const rect = item.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.9 && rect.bottom > window.innerHeight * 0.15;
}

// Помечает видимые элементы меню, чтобы включить эффект появления
function revealVisibleCards() {
  menuItems.forEach((item) => {
    if (!item.classList.contains("is-hidden") && isCardInViewport(item)) {
      item.classList.add("is-visible");
    }
  });
}

// Запускает наблюдатель для поочередного появления элементов
function setupRevealMotion() {
  if (!revealItems.length) {
    return;
  }

  if (prefersReducedMotion) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  document.body.classList.add("reveal-ready");

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.22, rootMargin: "0px 0px -8% 0px" }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
  revealVisibleCards();
}

const menuMotionState = {
  frameId: 0,
  activeSpotlight: null,
};

// Планирует перерасчет живого движения меню в ближайшем кадре
function requestMenuMotionUpdate() {
  if (menuMotionState.frameId !== 0) {
    return;
  }

  menuMotionState.frameId = window.requestAnimationFrame(() => {
    menuMotionState.frameId = 0;
    updateMenuMotion();
  });
}

// Подсвечивает один ближайший бургер и считает смещение для эффекта глубины
function updateMenuMotion() {
  if (!menuFeatures.length) {
    return;
  }

  const viewportMid = window.innerHeight * 0.5;
  let nextSpotlight = null;
  let nextDistance = Number.POSITIVE_INFINITY;

  menuFeatures.forEach((item) => {
    if (item.classList.contains("is-hidden")) {
      return;
    }

    const rect = item.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      return;
    }

    const cardMid = rect.top + rect.height / 2;
    const ratio = Math.max(-1, Math.min(1, (cardMid - viewportMid) / viewportMid));
    item.style.setProperty("--parallax-y", `${(-ratio * 14).toFixed(2)}px`);
    item.style.setProperty("--tilt-rot", `${(-ratio * 1.3).toFixed(2)}deg`);

    const distance = Math.abs(cardMid - viewportMid);
    if (distance < nextDistance) {
      nextDistance = distance;
      nextSpotlight = item;
    }
  });

  if (menuMotionState.activeSpotlight !== nextSpotlight) {
    if (menuMotionState.activeSpotlight) {
      menuMotionState.activeSpotlight.classList.remove("is-spotlight");
    }

    if (nextSpotlight) {
      nextSpotlight.classList.add("is-spotlight");
    }

    menuMotionState.activeSpotlight = nextSpotlight;
  }
}

// Добавляет легкий горизонтальный сдвиг от движения мыши
function handleMenuPointerMove(event) {
  const ratioX = event.clientX / Math.max(window.innerWidth, 1) - 0.5;

  menuFeatures.forEach((item) => {
    if (item.classList.contains("is-hidden")) {
      return;
    }

    const intensity = item.classList.contains("is-spotlight") ? 14 : 8;
    item.style.setProperty("--parallax-x", `${(ratioX * intensity).toFixed(2)}px`);
  });
}

// Возвращает изображения в нейтральную позицию, когда курсор ушел
function resetMenuPointerShift() {
  menuFeatures.forEach((item) => {
    item.style.setProperty("--parallax-x", "0px");
  });
}

// Включает живое движение картинок меню
function setupMenuMotion() {
  if (!menuFeatures.length) {
    return;
  }

  if (isPerformanceLite) {
    menuFeatures[0]?.classList.add("is-spotlight");
    return;
  }

  requestMenuMotionUpdate();
  window.addEventListener("scroll", requestMenuMotionUpdate, { passive: true });
  window.addEventListener("resize", requestMenuMotionUpdate);
  if (menuSection) {
    menuSection.addEventListener("mousemove", handleMenuPointerMove, { passive: true });
    menuSection.addEventListener("mouseleave", resetMenuPointerShift);
  }
}

// Переключает видимость маленького блока ингредиентов у выбранного бургера
function setMenuIngredientOpen(item, open) {
  item.classList.toggle("is-open", open);
  item.setAttribute("aria-expanded", open ? "true" : "false");
}

// Закрывает все открытые блоки ингредиентов, кроме переданного
function closeAllMenuIngredients(exceptItem = null) {
  menuFeatures.forEach((item) => {
    if (item === exceptItem) {
      return;
    }

    setMenuIngredientOpen(item, false);
  });
}

// Настраивает клик по бургеру: открывается только один маленький блок ингредиентов
function setupMenuIngredientToggle() {
  if (!menuFeatures.length) {
    return;
  }

  menuFeatures.forEach((item) => {
    const detail = item.querySelector(".menu-detail");
    if (!detail) {
      return;
    }

    const burgerName = item.querySelector("h3")?.textContent?.trim() || "Burger";
    item.setAttribute("role", "button");
    item.setAttribute("tabindex", "0");
    item.setAttribute("aria-expanded", "false");
    item.setAttribute("aria-label", `${burgerName} ingredients`);

    const toggleOpen = () => {
      const nextState = !item.classList.contains("is-open");
      closeAllMenuIngredients(item);
      setMenuIngredientOpen(item, nextState);
    };

    item.addEventListener("click", toggleOpen);
    item.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }

      event.preventDefault();
      toggleOpen();
    });
  });
}

// Автоматически закрывает открытые ингредиенты при скролле страницы
function setupCloseIngredientsOnScroll() {
  if (!menuFeatures.length) {
    return;
  }

  let closeIngredientsOnScrollTimer = 0;
  window.addEventListener(
    "scroll",
    () => {
      window.clearTimeout(closeIngredientsOnScrollTimer);
      closeIngredientsOnScrollTimer = window.setTimeout(() => {
        closeAllMenuIngredients();
      }, 80);
    },
    { passive: true }
  );
}

// Читает waitlist из localStorage
function readWaitlist() {
  try {
    const raw = localStorage.getItem(WAITLIST_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Сохраняет waitlist в localStorage
function saveWaitlist(entries) {
  try {
    localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

// Показывает сообщение об успехе или ошибке формы
function setStatus(message, type = "success") {
  if (!formStatus) {
    return;
  }

  formStatus.textContent = message;
  formStatus.classList.remove("is-success", "is-error");
  formStatus.classList.add(type === "error" ? "is-error" : "is-success");
}

// Обновляет счетчик записавшихся пользователей
function updateCrewCount() {
  if (!crewCount) {
    return;
  }

  const total = readWaitlist().length;
  if (total === 0) {
    crewCount.textContent = "No launch members have joined yet.";
    return;
  }

  crewCount.textContent = `${total} member${total === 1 ? "" : "s"} on the launch access list.`;
}

// Makes the launch count line act as a quick shortcut to the form
function setupCrewCountShortcut() {
  if (!crewCount || !crewForm) {
    return;
  }

  crewCount.setAttribute("role", "button");
  crewCount.setAttribute("tabindex", "0");
  crewCount.setAttribute("aria-label", "Open launch access form");

  const goToCrewForm = () => {
    crewForm.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      if (crewNameInput) {
        crewNameInput.focus();
      }
    }, 220);
  };

  crewCount.addEventListener("click", goToCrewForm);
  crewCount.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    goToCrewForm();
  });
}

// Фильтрация меню по вкладкам
tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const filter = tab.dataset.filter;

    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
    });

    menuItems.forEach((item) => {
      const visible = filter === "all" || item.classList.contains(filter);
      item.classList.toggle("is-hidden", !visible);
      item.setAttribute("aria-hidden", visible ? "false" : "true");

      if (!visible && item.classList.contains("menu-feature")) {
        setMenuIngredientOpen(item, false);
      }
    });

    revealVisibleCards();
    requestMenuMotionUpdate();
  });
});

setupRevealMotion();
setupMenuMotion();
setupMenuIngredientToggle();
setupCloseIngredientsOnScroll();
setupSectionTracking();
setupNavDrawer();
updateScrollProgress();
window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);

if (backToTopButton) {
  backToTopButton.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Показывает сообщение внутри модального окна инвестора
function setInvestorStatus(message, type = "success") {
  if (!investorFormStatus) {
    return;
  }

  investorFormStatus.textContent = message;
  investorFormStatus.classList.remove("is-success", "is-error");
  investorFormStatus.classList.add(type === "error" ? "is-error" : "is-success");
}

// Открывает модальное окно и ставит фокус в первое поле
function openInvestorModal() {
  if (!investorModal) {
    return;
  }

  investorModal.hidden = false;
  document.body.classList.add("is-modal-open");
  if (investorPrimaryInput) {
    investorPrimaryInput.focus();
  }
}

// Закрывает модальное окно
function closeInvestorModal() {
  if (!investorModal) {
    return;
  }

  investorModal.hidden = true;
  document.body.classList.remove("is-modal-open");
}

// Собирает текст сообщения для WhatsApp с контактами гостя
function buildLeadWhatsAppText(data) {
  const normalizedType = leadTypeOptions.has(data.leadType) ? data.leadType : "Other";
  return [
    `[UFO LEAD: ${normalizedType.toUpperCase()}]`,
    "",
    `Source: ${data.source}`,
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone || "N/A"}`,
    `Company: ${data.company || "N/A"}`,
    `Message: ${data.message || "N/A"}`,
    `Timestamp: ${new Date().toISOString()}`,
  ].join("\n");
}

// Открывает WhatsApp с готовым текстом для отправки
function openWhatsAppWithText(messageText) {
  if (!investorWhatsAppNumber || investorWhatsAppRaw === "REPLACE_WITH_REAL_NUMBER") {
    return false;
  }

  const waUrl = `https://wa.me/${investorWhatsAppNumber}?text=${encodeURIComponent(messageText)}`;
  const popup = window.open(waUrl, "_blank", "noopener,noreferrer");
  if (!popup) {
    window.location.href = waUrl;
  }

  return true;
}

// Fallback for Pluto visual: prefer Pluto, then Earth, then Jupiter
function setupPlutoAssetFallback() {
  const plutoImage = document.querySelector('[data-planet="pluto"] img');
  if (!plutoImage) {
    return;
  }

  const candidates = ["assets/media/pluto.png", "assets/media/earth.png", "assets/media/jupiter.png"];
  let currentIndex = Math.max(candidates.indexOf(plutoImage.getAttribute("src") || ""), 0);

  plutoImage.addEventListener("error", () => {
    const nextIndex = currentIndex + 1;
    if (nextIndex >= candidates.length) {
      return;
    }

    currentIndex = nextIndex;
    plutoImage.src = candidates[currentIndex];
  });
}

openInvestorButtons.forEach((button) => {
  button.addEventListener("click", () => {
    openInvestorModal();
  });
});

closeInvestorButtons.forEach((button) => {
  button.addEventListener("click", () => {
    closeInvestorModal();
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navToggle && navToggle.classList.contains("is-open")) {
    closeNavMenu();
  }

  if (event.key === "Escape" && investorModal && !investorModal.hidden) {
    closeInvestorModal();
  }
});

if (investorForm) {
  investorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(investorForm);
    const name = String(formData.get("name") || "").trim();
    const leadType = String(formData.get("leadType") || "").trim();
    const email = String(formData.get("email") || "")
      .trim()
      .toLowerCase();
    const phone = String(formData.get("phone") || "").trim();
    const company = String(formData.get("company") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const phoneDigits = phone.replace(/\D/g, "");

    if (name.length < 2) {
      setInvestorStatus("Please enter a valid name (at least 2 characters).", "error");
      return;
    }

    if (!emailPattern.test(email)) {
      setInvestorStatus("Please enter a valid email address.", "error");
      return;
    }

    if (!leadTypeOptions.has(leadType)) {
      setInvestorStatus("Please select a valid lead type.", "error");
      return;
    }

    if (phoneDigits.length < 6) {
      setInvestorStatus("Please enter a valid phone/WhatsApp number.", "error");
      return;
    }

    const messageText = buildLeadWhatsAppText({
      source: "Investor modal form",
      leadType,
      name,
      email,
      phone,
      company,
      message,
    });

    if (!openWhatsAppWithText(messageText)) {
      setInvestorStatus("WhatsApp contact is not configured yet.", "error");
      return;
    }

    setInvestorStatus("WhatsApp opened with your contact details.", "success");
    investorForm.reset();
    setTimeout(() => closeInvestorModal(), 500);
  });
}

if (crewForm && formStatus) {
  // Загружаем стартовое значение счетчика
  updateCrewCount();
  setupCrewCountShortcut();

  // Проверяем форму и сохраняем данные пользователя
  crewForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(crewForm);
    const name = String(formData.get("name") || "").trim();
    const leadType = "Customer";
    const email = String(formData.get("email") || "")
      .trim()
      .toLowerCase();
    const phone = String(formData.get("phone") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const phoneDigits = phone.replace(/\D/g, "");

    if (name.length < 2) {
      setStatus("Please enter a valid name (at least 2 characters).", "error");
      return;
    }

    if (!emailPattern.test(email)) {
      setStatus("Please enter a valid email address.", "error");
      return;
    }

    if (phoneDigits.length < 6) {
      setStatus("Please enter a valid phone/WhatsApp number.", "error");
      return;
    }

    const waitlist = readWaitlist();
    const duplicate = waitlist.some((entry) => String(entry.email).toLowerCase() === email);

    if (duplicate) {
      setStatus("This email is already on the launch access list.", "error");
      return;
    }

    const messageText = buildLeadWhatsAppText({
      source: "Crew waitlist form",
      leadType,
      name,
      email,
      phone,
      message,
    });

    setStatus("Opening WhatsApp...", "success");

    if (!openWhatsAppWithText(messageText)) {
      setStatus("WhatsApp contact is not configured yet.", "error");
      return;
    }

    waitlist.push({
      name,
      email,
      leadType,
      phone,
      message,
      createdAt: new Date().toISOString(),
    });

    if (!saveWaitlist(waitlist)) {
      setStatus(
        "WhatsApp opened, but local save failed. Please submit again so we can keep your launch access entry.",
        "error"
      );
      return;
    }

    setStatus(`Thanks ${name}! WhatsApp opened and your launch access is saved.`, "success");
    crewForm.reset();
    updateCrewCount();
  });
}

setupPlutoAssetFallback();
