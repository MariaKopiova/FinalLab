import { addAsset, removeAssetById } from "./data.js";
import { renderPortfolio, updateTotalKPI, showToast, animateCounterElement } from "./render.js";

document.addEventListener("DOMContentLoaded", () => {
  // 1. ПЕРЕКЛЮЧЕНИЕ ТЕМЫ
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  const themeStatus = document.getElementById("theme-status");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const isDark = htmlEl.getAttribute("data-theme") === "dark";
      const nextTheme = isDark ? "light" : "dark";
      htmlEl.setAttribute("data-theme", nextTheme);

      if (themeLabel) themeLabel.textContent = isDark ? "Тёмная тема" : "Светлая тема";
      if (themeStatus) themeStatus.textContent = isDark ? "Включить тёмную тему" : "Включить светлую тему";
      themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Переключить на тёмную тему" : "Переключить на светлую тему"
      );
    });
  }

  // 2. ДЕЛЕГИРОВАНИЕ УДАЛЕНИЯ АКТИВА
  const assetsListEl = document.getElementById("assets-list");
  if (assetsListEl) {
    assetsListEl.addEventListener("click", (e) => {
      const deleteBtn = e.target.closest(".delete-asset-btn");
      if (!deleteBtn) return;

      const id = Number(deleteBtn.dataset.id);
      const removedItem = removeAssetById(id);

      renderPortfolio();
      updateTotalKPI();

      if (removedItem) {
        showToast(`Актив «${removedItem.ticker}» удалён из портфеля`);
      }
    });
  }

  // 3. ТАБЫ С НАВИГАЦИЕЙ СТРЕЛКАМИ
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tab) {
    tabs.forEach((t) => {
      const isTarget = t === tab;
      t.setAttribute("aria-selected", String(isTarget));
      t.setAttribute("tabindex", isTarget ? "0" : "-1");
    });

    panels.forEach((panel) => {
      panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    });

    tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));

    tab.addEventListener("keydown", (e) => {
      let nextIndex = null;
      if (e.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") nextIndex = 0;
      if (e.key === "End") nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        e.preventDefault();
        activateTab(tabs[nextIndex]);
      }
    });
  });

  // 4. АККОРДЕОН
  const accordion = document.getElementById("risks-accordion");
  if (accordion) {
    accordion.addEventListener("click", (e) => {
      const trigger = e.target.closest(".accordion__trigger");
      if (!trigger) return;

      const isExpanded = trigger.getAttribute("aria-expanded") === "true";
      const panelId = trigger.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      trigger.setAttribute("aria-expanded", String(!isExpanded));
      if (panel) panel.hidden = isExpanded;
    });
  }

  // 5. МОДАЛЬНОЕ ОКНО И ЖИВАЯ ВАЛИДАЦИЯ ФОРМЫ
  const modalEl = document.getElementById("asset-modal");
  const openModalBtn = document.getElementById("open-modal-btn");
  const emptyAddBtn = document.getElementById("empty-add-btn");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const cancelModalBtn = document.getElementById("cancel-modal-btn");
  const assetForm = document.getElementById("asset-form");
  let lastFocusedElement = null;

  function clearErrors() {
    if (!assetForm) return;
    assetForm.querySelectorAll("input").forEach((input) => {
      input.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
    });
    assetForm.querySelectorAll(".error-msg").forEach((span) => {
      span.textContent = "";
    });
  }

  function openModal() {
    if (!modalEl) return;
    lastFocusedElement = document.activeElement;
    modalEl.hidden = false;
    const firstInput = modalEl.querySelector("input");
    if (firstInput) firstInput.focus();
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    if (assetForm) assetForm.reset();
    clearErrors();
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  if (openModalBtn) openModalBtn.addEventListener("click", openModal);
  if (emptyAddBtn) emptyAddBtn.addEventListener("click", openModal);
  if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
  if (cancelModalBtn) cancelModalBtn.addEventListener("click", closeModal);

  if (modalEl) {
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) {
      closeModal();
    }
  });

  const validators = {
    ticker(value) {
      const trimmed = value.trim();
      if (!trimmed) return "Введите тикер актива.";
      if (trimmed.length < 2 || trimmed.length > 10) return "Тикер должен быть от 2 до 10 символов.";
      if (!/^[A-Za-z0-9]+$/.test(trimmed)) return "Допустимы только латинские буквы и цифры.";
      return "";
    },
    name(value) {
      const trimmed = value.trim();
      if (!trimmed) return "Укажите название бумаги.";
      if (trimmed.length < 3) return "Минимум 3 символа.";
      return "";
    },
    amount(value) {
      const num = Number(value);
      if (!value) return "Укажите сумму инвестиций.";
      if (Number.isNaN(num) || num < 100) return "Минимальная сумма — 100 ₽.";
      return "";
    },
    email(value) {
      const trimmed = value.trim();
      if (!trimmed) return "Введите email брокера.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "Некорректный формат email.";
      return "";
    }
  };

  function validateField(input) {
    const validator = validators[input.name];
    if (!validator) return true;

    const errorMessage = validator(input.value);
    const errorSpan = document.getElementById(`error-${input.name}`);

    if (errorMessage) {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      if (errorSpan) errorSpan.textContent = errorMessage;
      return false;
    } else {
      input.classList.remove("is-invalid");
      input.removeAttribute("aria-invalid");
      if (errorSpan) errorSpan.textContent = "";
      return true;
    }
  }

  if (assetForm) {
    const formInputs = Array.from(assetForm.querySelectorAll("input"));

    formInputs.forEach((input) => {
      input.addEventListener("blur", () => validateField(input));
      input.addEventListener("input", () => {
        if (input.classList.contains("is-invalid")) {
          validateField(input);
        }
      });
    });

    assetForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const isFormValid = formInputs.map(validateField).every(Boolean);

      if (!isFormValid) {
        const firstInvalid = formInputs.find((i) => i.classList.contains("is-invalid"));
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const newAsset = addAsset({
        ticker: assetForm.elements.namedItem("ticker").value,
        name: assetForm.elements.namedItem("name").value,
        type: assetForm.elements.namedItem("type").value,
        amount: assetForm.elements.namedItem("amount").value
      });

      renderPortfolio();
      updateTotalKPI();
      closeModal();
      showToast(`Актив ${newAsset.ticker} успешно добавлен в портфель`);
    });
  }

  // 6. ЗАПУСК ПРИЛОЖЕНИЯ (Skeleton -> Контент)
  const skeletonEl = document.getElementById("assets-skeleton");
  setTimeout(() => {
    if (skeletonEl) skeletonEl.classList.add("hidden");
    renderPortfolio();
    document.querySelectorAll("[data-counter]").forEach((el) => animateCounterElement(el));
  }, 600);
});
