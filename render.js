import { getPortfolio, getAllocationStats, getTotalAmount } from "./data.js";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Уведомления (Toast)
export function showToast(message) {
  const toastContainer = document.getElementById("toast-container");
  if (!toastContainer) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(20px)";
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

// Анимация числовых счётчиков
export function animateCounterElement(counter, newTarget = null) {
  if (!counter) return;
  if (newTarget !== null) {
    counter.dataset.counter = String(newTarget);
  }

  const target = parseFloat(counter.dataset.counter || "0");
  const decimals = parseInt(counter.dataset.decimals || "0", 10);
  const suffix = counter.dataset.suffix || "";
  const duration = 600;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = (target * eased).toFixed(decimals);

    counter.textContent =
      Number(current).toLocaleString("ru-RU", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }) + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

// Пересчёт общей суммы портфеля в KPI
export function updateTotalKPI() {
  const totalAmount = getTotalAmount();
  const totalCounter = document.querySelector('.kpi-card__value[data-suffix=" ₽"]');
  if (totalCounter) {
    animateCounterElement(totalCounter, totalAmount);
  }
}

// Отрисовка шкал аллокации
export function renderAllocation() {
  const allocationBarsEl = document.getElementById("allocation-bars");
  if (!allocationBarsEl) return;

  const stats = getAllocationStats();
  if (stats.length === 0) {
    allocationBarsEl.innerHTML = "<p>Добавьте активы для расчёта аллокации.</p>";
    return;
  }

  const fragment = document.createDocumentFragment();
  stats.forEach(({ type, sum, percent }) => {
    const div = document.createElement("div");
    div.className = "alloc-item";
    div.innerHTML = `
      <div class="alloc-item__head">
        <span>${escapeHtml(type)}</span>
        <span>${percent}% (${sum.toLocaleString("ru-RU")} ₽)</span>
      </div>
      <div class="alloc-track" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(type)}: ${percent}%">
        <div class="alloc-fill" style="width: ${percent}%"></div>
      </div>
    `;
    fragment.appendChild(div);
  });

  allocationBarsEl.innerHTML = "";
  allocationBarsEl.appendChild(fragment);
}

// Отрисовка таблицы активов и пустого состояния
export function renderPortfolio() {
  const items = getPortfolio();
  const assetsCountEl = document.getElementById("assets-count");
  const tableWrapperEl = document.getElementById("assets-table-wrapper");
  const emptyStateEl = document.getElementById("empty-state");
  const assetsListEl = document.getElementById("assets-list");

  if (assetsCountEl) {
    assetsCountEl.textContent = String(items.length);
  }

  if (items.length === 0) {
    if (tableWrapperEl) tableWrapperEl.classList.add("hidden");
    if (emptyStateEl) emptyStateEl.classList.remove("hidden");
    renderAllocation();
    return;
  }

  if (emptyStateEl) emptyStateEl.classList.add("hidden");
  if (tableWrapperEl) tableWrapperEl.classList.remove("hidden");

  if (assetsListEl) {
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${escapeHtml(item.ticker)}</strong><br><small>${escapeHtml(item.name)}</small></td>
        <td>${escapeHtml(item.type)}</td>
        <td>${item.amount.toLocaleString("ru-RU")} ₽</td>
        <td><span class="badge badge--success">${escapeHtml(item.yield)}</span></td>
        <td>
          <button type="button" class="icon-btn delete-asset-btn" data-id="${item.id}" aria-label="Удалить актив ${escapeHtml(item.name)}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            </svg>
          </button>
        </td>
      `;
      fragment.appendChild(tr);
    });

    assetsListEl.innerHTML = "";
    assetsListEl.appendChild(fragment);
  }

  renderAllocation();
}
