/**
 * Money parsing for spoken / typed Chinese expense sentences.
 *
 * Everything here is pure: no storage, no settings, no DOM. That keeps the
 * hard part ("12块5" is 12.5 yuan, "十二块五" is 12.5 yuan, "35" is 35 yuan)
 * unit-testable without a browser.
 */

const CN_DIGITS: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  壹: 1,
  二: 2,
  两: 2,
  贰: 2,
  三: 3,
  叁: 3,
  四: 4,
  肆: 4,
  五: 5,
  伍: 5,
  六: 6,
  陆: 6,
  七: 7,
  柒: 7,
  八: 8,
  捌: 8,
  九: 9,
  玖: 9,
};

const CN_UNITS: Record<string, number> = {
  十: 10,
  拾: 10,
  百: 100,
  佰: 100,
  千: 1000,
  仟: 1000,
};

/**
 * Parse a Chinese numeral such as 十二 / 二十 / 三十五 / 一百二十 / 两.
 * Returns null when the string is not a single well-formed numeral.
 */
export function parseChineseNumber(text: string): number | null {
  if (!text) return null;
  let total = 0;
  let current = 0;
  let sawAny = false;
  for (const ch of text) {
    if (ch in CN_DIGITS) {
      current = CN_DIGITS[ch];
      sawAny = true;
      continue;
    }
    if (ch in CN_UNITS) {
      const unit = CN_UNITS[ch];
      if (current === 0) current = 1; // 十二 → 一十二
      total += current * unit;
      current = 0;
      sawAny = true;
      continue;
    }
    return null;
  }
  if (!sawAny) return null;
  return total + current;
}

/** 元 amount that carries an explicit unit: 12块 / 12.5元 / ¥35 / 十二块. */
const ARABIC_WITH_UNIT =
  /(\d+(?:\.\d+)?)\s*(?:块钱|块|元钱|元|圆|rmb|¥|￥)\s*(?:([0-9])\s*(?:毛|角)?)?/i;

/** 十二块五 / 三十五元 / 两百块 (Chinese numerals must carry a unit). */
const CHINESE_WITH_UNIT =
  /([零〇一壹二两贰三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟]+)\s*(?:块钱|块|元钱|元|圆)\s*([零〇一壹二两贰三叁四肆五伍六陆七柒八捌九玖])?\s*(?:毛|角)?/;

/** A trailing counter means the digit is a quantity, not 角. */
const COUNTER_AFTER_DIGIT = /^\s*(?:个|件|杯|份|瓶|张|只|次|人|斤|袋|盒|包|本|条|套|克|斤|公里|km|小时)/;

export interface AmountHit {
  cents: number;
  /** Character range in the source string, so callers can strip it. */
  start: number;
  end: number;
}

/**
 * Find the amount in one clause. Returns cents.
 *
 * Order matters: an explicit unit ("35块") always beats a bare number, and a
 * trailing digit after the unit is 角 ("12块5" → 12.50), never a new amount.
 */
export function findAmount(segment: string): AmountHit | null {
  const arabic = ARABIC_WITH_UNIT.exec(segment);
  if (arabic) {
    const yuan = Number(arabic[1]);
    if (!Number.isFinite(yuan)) return null;
    let cents = Math.round(yuan * 100);
    if (arabic[2]) {
      const rest = segment.slice(arabic.index + arabic[0].length);
      if (!COUNTER_AFTER_DIGIT.test(rest)) {
        cents += Number(arabic[2]) * 10;
      }
    }
    return { cents, start: arabic.index, end: arabic.index + arabic[0].length };
  }

  const chinese = CHINESE_WITH_UNIT.exec(segment);
  if (chinese) {
    const yuan = parseChineseNumber(chinese[1]);
    if (yuan === null) return null;
    let cents = Math.round(yuan * 100);
    if (chinese[2]) {
      const jiao = CN_DIGITS[chinese[2]];
      if (jiao !== undefined) cents += jiao * 10;
    }
    return { cents, start: chinese.index, end: chinese.index + chinese[0].length };
  }

  return null;
}

/**
 * The amount of a clause in cents, or null when the clause has no number.
 * Bare numbers use the last one ("打车 18" → 18.00).
 */
export function parseAmount(segment: string): number | null {
  const hit = findAmount(segment);
  if (hit) return hit.cents;
  const list = Array.from(segment.matchAll(/(\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
  const numbers = list.filter((n) => Number.isFinite(n));
  if (numbers.length === 0) {
    // A clause with only Chinese numerals and no unit is too ambiguous
    // ("买了三杯" is a quantity), so leave it to the caller.
    return null;
  }
  const last = numbers[numbers.length - 1];
  return Math.round(last * 100);
}

/** Strip amounts, dates and punctuation so what is left reads as the note. */
export function stripAmounts(segment: string): string {
  return segment
    .replace(
      /\d+(?:\.\d+)?\s*(?:块钱|块|元钱|元|圆|rmb|¥|￥)\s*[0-9]?\s*(?:毛|角)?/gi,
      " "
    )
    .replace(/[零〇一壹二两贰三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟]+\s*(?:块钱|块|元钱|元|圆)\s*[零〇一壹二两贰三叁四肆五伍六陆七柒八捌九玖]?\s*(?:毛|角)?/g, " ")
    .replace(/\d+(?:\.\d+)?\s*(?:元|块|圆)?/gi, " ")
    .replace(/(?:今天|昨天|前天|大前天)/g, " ")
    .replace(/[，,。；;、\s]+/g, " ")
    .trim();
}
