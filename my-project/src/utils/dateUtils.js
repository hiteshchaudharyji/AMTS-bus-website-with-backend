// Local calendar-date helpers (avoids UTC off-by-one shifts near midnight in IST and other timezones).

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalTodayIso(baseDate = new Date()) {
  return toIsoDate(baseDate);
}

export function addMonthsLocalIso(months, baseDate = new Date()) {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  next.setMonth(next.getMonth() + months);
  return toIsoDate(next);
}

export function parseLocalDate(value) {
  if (!value || typeof value !== "string") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    const parsed = new Date(y, m - 1, d);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatLocalDate(value) {
  if (!value) return "—";
  if (String(value).toLowerCase() === "lifetime") return "Lifetime";
  const parsed = parseLocalDate(value);
  if (!parsed) return String(value);
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getDaysLeftFrom(expiry, referenceDate = new Date()) {
  if (!expiry) return 0;
  if (String(expiry).toLowerCase() === "lifetime") return 365;
  const expiryDate = parseLocalDate(expiry);
  if (!expiryDate) return 0;
  const todayLocal = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = expiryDate.getTime() - todayLocal.getTime();
  return Math.max(0, Math.ceil(diffMs / 86400000));
}
