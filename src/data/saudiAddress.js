const RAW_REGIONS = [
  {
    name: "الرياض",
    cities: [
      "الرياض",
      "الدرعية",
      "الخرج",
      "الدوادمي",
      "المجمعة",
      "القويعية",
      "وادي الدواسر",
      "الأفلاج",
      "الزلفي",
      "شقراء",
      "حوطة بني تميم",
      "عفيف",
      "السليل",
      "ضرما",
      "المزاحمية",
      "رماح",
      "ثادق",
      "حريملاء",
      "الحريق",
      "الغاط",
    ],
  },
  {
    name: "مكة المكرمة",
    cities: [
      "مكة المكرمة",
      "جدة",
      "الطائف",
      "القنفذة",
      "الليث",
      "رابغ",
      "خليص",
      "رنية",
      "تربة",
      "الخرمة",
      "الجموم",
      "الكامل",
      "المويه",
      "العرضيات",
    ],
  },
  {
    name: "المدينة المنورة",
    cities: ["المدينة المنورة", "ينبع", "العلا", "مهد الذهب", "الحناكية", "بدر", "خيبر", "وادي الفرع"],
  },
  {
    name: "القصيم",
    cities: [
      "بريدة",
      "عنيزة",
      "الرس",
      "المذنب",
      "البكيرية",
      "البدائع",
      "الأسياح",
      "النبهانية",
      "عيون الجواء",
      "رياض الخبراء",
      "عقلة الصقور",
      "الشماسية",
      "ضرية",
    ],
  },
  {
    name: "الشرقية",
    cities: [
      "الدمام",
      "الخبر",
      "الظهران",
      "الأحساء",
      "حفر الباطن",
      "الجبيل",
      "القطيف",
      "الخفجي",
      "رأس تنورة",
      "بقيق",
      "النعيرية",
      "قرية العليا",
    ],
  },
  {
    name: "عسير",
    cities: [
      "أبها",
      "خميس مشيط",
      "بيشة",
      "النماص",
      "محايل عسير",
      "سراة عبيدة",
      "تثليث",
      "رجال ألمع",
      "أحد رفيدة",
      "بلقرن",
      "المجاردة",
      "ظهران الجنوب",
      "بارق",
    ],
  },
  {
    name: "تبوك",
    cities: ["تبوك", "الوجه", "ضباء", "تيماء", "حقل", "أملج", "البدع"],
  },
  {
    name: "حائل",
    cities: ["حائل", "بقعاء", "الغزالة", "الشنان", "السليمي", "الحائط", "الشملي", "موقق"],
  },
  {
    name: "الحدود الشمالية",
    cities: ["عرعر", "رفحاء", "طريف", "العويقيلة"],
  },
  {
    name: "جازان",
    cities: [
      "جازان",
      "صبيا",
      "أبو عريش",
      "صامطة",
      "بيش",
      "الدرب",
      "الحرث",
      "ضمد",
      "الريث",
      "فرسان",
      "أحد المسارحة",
      "العارضة",
    ],
  },
  {
    name: "نجران",
    cities: ["نجران", "شرورة", "حبونا", "بدر الجنوب", "يدمة", "ثار", "خباش", "الخرخير"],
  },
  {
    name: "الباحة",
    cities: ["الباحة", "بلجرشي", "المندق", "المخواة", "العقيق", "قلوة", "القرى"],
  },
  {
    name: "الجوف",
    cities: ["سكاكا", "القريات", "دومة الجندل", "طبرجل"],
  },
];

export const SAUDI_REGIONS = RAW_REGIONS.map((region) => ({
  name: region.name,
  cities: [
    region.cities[0],
    ...region.cities.slice(1).sort((left, right) => left.localeCompare(right, "ar")),
  ],
}));

// Every city, for one city box: the region is worked out from the city.
export const ALL_SAUDI_CITIES = Array.from(
  new Set(SAUDI_REGIONS.flatMap((region) => region.cities))
).sort((left, right) => left.localeCompare(right, "ar"));

export function regionForCity(city) {
  return SAUDI_REGIONS.find((item) => item.cities.includes(city))?.name || "";
}

export function citiesForRegion(region) {
  return SAUDI_REGIONS.find((item) => item.name === region)?.cities || [];
}

export function isSaudiCityInRegion(region, city) {
  return citiesForRegion(region).includes(city);
}

export function isSaudiMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");

  if (digits.length === 10 && digits.startsWith("05")) {
    return true;
  }

  if (digits.length === 9 && digits.startsWith("5")) {
    return true;
  }

  return digits.length === 12 && digits.startsWith("9665");
}
