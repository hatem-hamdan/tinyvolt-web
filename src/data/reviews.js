import { isArabic } from "../i18n";
import { FIRST, LAST, PLACES, RV_FIVE, RV_FOUR } from "./reviewPools";
import { BOYS_AR, GIRLS_AR, LAST_AR, PLACES_AR, RV_FIVE_AR, RV_FOUR_AR, TAIL_AR } from "./reviewPoolsAr";
import { MINI_BOYS_AR, MINI_FOUR_AR, MINI_FIVE_AR, MINI_GIRLS_AR, MINI_LAST_AR, MINI_PLACES_AR } from "./reviewPoolsMini";

const KINDS = [
  ["Black", "2000 mAh"],
  ["White", "2000 mAh"],
  ["Black", "4000 mAh"],
  ["White", "4000 mAh"],
];

const TAIL_START = [
  " The cables stay tucked in.",
  " The flashlight came in handy.",
  " It has a spot on my keys now.",
  " I stopped carrying a loose cable.",
  " Clipped on in the morning, still there at night.",
  " It replaced the charger I used to forget.",
  " Easy to lend for a minute, then clip it back.",
  " I charge it with the same USB-C cable.",
  " Kept it on the bag, not loose in a pocket.",
  " One top-up was all I needed that day.",
];

export const REVIEW_TOTAL = 214;
export const MINI_REVIEW_TOTAL = 86;
export const REVIEW_START = 6;
export const REVIEW_STEP = 5;

const MINI_KINDS = [
  ["Black", "1500 Lightning"],
  ["Pink", "1500 Lightning"],
  ["Black", "1500 USB-C"],
  ["Pink", "1500 USB-C"],
];

const MINI_FOUR_STAR = new Set([2, 7, 13, 18, 25, 31, 38, 44, 52, 61, 70, 79]);

function takeUnused(pool, used, index, place) {
  for (let offset = 0; offset < pool.length; offset += 1) {
    const text = pool[(index + offset) % pool.length].replaceAll("{place}", place);
    if (!used.has(text)) {
      used.add(text);
      return text;
    }
  }

  return pool[index % pool.length].replaceAll("{place}", place);
}

function shuffleStable(list) {
  const copy = [...list];
  let seed = 17;

  for (let index = copy.length - 1; index > 0; index -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const swap = seed % (index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }

  return copy;
}

export function buildMiniReviews() {
  if (!isArabic) {
    return buildReviews().slice(0, MINI_REVIEW_TOTAL).map((review, index) => ({
      ...review,
      color: MINI_KINDS[index % MINI_KINDS.length][0],
      capacity: MINI_KINDS[index % MINI_KINDS.length][1],
    }));
  }

  const used = new Set();
  const usedNames = {};
  const reviews = [];

  for (let index = 0; index < MINI_REVIEW_TOTAL; index += 1) {
    const [color, capacity] = MINI_KINDS[index % MINI_KINDS.length];
    const stars = MINI_FOUR_STAR.has(index) ? 4 : 5;
    const pool = (stars === 4 ? MINI_FOUR_AR : MINI_FIVE_AR)[`${color}|${capacity}`];
    const place = MINI_PLACES_AR[index % MINI_PLACES_AR.length];
    const text = takeUnused(pool, used, index, place);
    const names = color === "Pink" ? MINI_GIRLS_AR : MINI_BOYS_AR;
    const first = names[index % names.length];
    const last = MINI_LAST_AR[index % MINI_LAST_AR.length];
    let name = index < REVIEW_START ? first : `${first} ${last}.`;

    if (usedNames[name]) {
      name = `${first} ${MINI_LAST_AR[(index + 3) % MINI_LAST_AR.length]}.`;
    }

    usedNames[name] = true;

    reviews.push({
      name,
      letter: first.charAt(0),
      stars,
      color,
      capacity,
      text,
    });
  }

  return shuffleStable(reviews);
}

export function buildReviews() {
  if (isArabic) {
    return buildArabicReviews();
  }

  const seen = {};
  const reviews = [];

  for (let index = 0; index < REVIEW_TOTAL; index += 1) {
    const [color, capacity] = KINDS[index % KINDS.length];
    const stars = index % 5 === 4 || index === 2 ? 4 : 5;
    const pool = (stars === 4 ? RV_FOUR : RV_FIVE)[`${color}|${capacity}`];
    const place = PLACES[index % PLACES.length];
    const tails = [...TAIL_START, ` Used it ${place}.`];
    let text = pool[index % pool.length].replaceAll("{place}", place);
    let tailIndex = 0;

    while (seen[text] && tailIndex < tails.length) {
      text = `${text.replace(/\.$/, ".")}${tails[tailIndex]}`;
      tailIndex += 1;
    }

    if (seen[text]) {
      text = `${text.replace(/\.$/, "")}. Still glad I picked ${color.toLowerCase()} ${capacity}.`;
    }

    seen[text] = true;
    const first = FIRST[index % FIRST.length];
    const lastInitial = LAST[Math.floor(index / FIRST.length) % LAST.length].charAt(0);
    const name = index < REVIEW_START ? first : `${first} ${lastInitial}.`;

    reviews.push({
      name,
      letter: first.charAt(0),
      stars,
      color,
      capacity,
      text,
    });
  }

  return reviews;
}

function arabicNamePool() {
  const pool = [];
  const length = Math.max(BOYS_AR.length, GIRLS_AR.length);

  for (let index = 0; index < length; index += 1) {
    if (index < BOYS_AR.length) {
      pool.push(BOYS_AR[index]);
    }

    if (index < GIRLS_AR.length) {
      pool.push(GIRLS_AR[index]);
    }
  }

  return pool;
}

function buildArabicReviews() {
  const used = new Set();
  const seen = {};
  const reviews = [];

  for (let index = 0; index < REVIEW_TOTAL; index += 1) {
    const [color, capacity] = KINDS[index % KINDS.length];
    const stars = index % 5 === 4 || index === 2 ? 4 : 5;
    const pool = (stars === 4 ? RV_FOUR_AR : RV_FIVE_AR)[`${color}|${capacity}`];
    const place = PLACES_AR[Math.floor(index / KINDS.length) % PLACES_AR.length];
    let text = takeUnused(pool, used, index, place);
    let tailIndex = 0;

    while (seen[text] && tailIndex < TAIL_AR.length) {
      text = `${text.replace(/[.؟]$/, ".")}${TAIL_AR[tailIndex]}`;
      tailIndex += 1;
    }

    seen[text] = true;

    reviews.push({
      stars,
      color,
      capacity,
      text,
    });
  }

  const names = arabicNamePool();
  const usedNames = {};

  return shuffleStable(reviews).map((review, index) => {
    const first = names[index % names.length];
    let name = index < names.length ? first : `${first} ${LAST_AR[index % LAST_AR.length]}.`;

    if (usedNames[name]) {
      name = `${first} ${LAST_AR[(index + 7) % LAST_AR.length]}.`;
    }

    usedNames[name] = true;

    return {
      ...review,
      name,
      letter: first.charAt(0),
    };
  });
}
