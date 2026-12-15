import { isArabic } from "../i18n";

const AR_DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function riyadhDay(daysAhead) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + daysAhead));
  return date.getUTCDay();
}

export function arrivalWindow() {
  const days = isArabic ? AR_DAYS : EN_DAYS;
  return {
    startName: days[riyadhDay(1)],
    endName: days[riyadhDay(5)],
  };
}

export function arrivalLine() {
  const { startName, endName } = arrivalWindow();

  if (startName === endName) {
    return isArabic ? `يوصلك يوم ${startName}` : `Arrives ${startName}`;
  }

  return isArabic ? `يوصلك بين ${startName} و${endName}` : `Arrives ${startName}–${endName}`;
}
