// Начальное состояние портфеля
let portfolio = [
  { id: 1, ticker: "SBER", name: "Сбербанк ПАО", type: "Акции", amount: 520000, yield: "+21.4%" },
  { id: 2, ticker: "OFZ26238", name: "ОФЗ 26238", type: "Облигации", amount: 610000, yield: "+14.8%" },
  { id: 3, ticker: "GOLD", name: "БПИФ Золото", type: "Фонды / Золото", amount: 320000, yield: "+19.1%" }
];

export function getPortfolio() {
  return [...portfolio];
}

export function addAsset(assetData) {
  const newAsset = {
    id: Date.now(),
    ticker: assetData.ticker.trim().toUpperCase(),
    name: assetData.name.trim(),
    type: assetData.type,
    amount: Number(assetData.amount),
    yield: "+12.5%"
  };
  portfolio.push(newAsset);
  return newAsset;
}

export function removeAssetById(id) {
  const target = portfolio.find((item) => item.id === id);
  portfolio = portfolio.filter((item) => item.id !== id);
  return target || null;
}

export function getTotalAmount() {
  return portfolio.reduce((sum, item) => sum + item.amount, 0);
}

export function getAllocationStats() {
  const total = getTotalAmount();
  if (total === 0) return [];

  const groups = {};
  portfolio.forEach((item) => {
    groups[item.type] = (groups[item.type] || 0) + item.amount;
  });

  return Object.entries(groups).map(([type, sum]) => ({
    type,
    sum,
    percent: ((sum / total) * 100).toFixed(1)
  }));
}
