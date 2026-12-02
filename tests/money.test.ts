/**
 * Zero-dependency test runner: Node 22 strips TypeScript types on import, so
 * `node --test tests/*.test.ts` needs no build step and no extra packages.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { findAmount, parseAmount, parseChineseNumber, stripAmounts } from "../src/lib/money.ts";

test("parseChineseNumber handles units", () => {
  assert.equal(parseChineseNumber("十二"), 12);
  assert.equal(parseChineseNumber("二十"), 20);
  assert.equal(parseChineseNumber("三十五"), 35);
  assert.equal(parseChineseNumber("一百二十"), 120);
  assert.equal(parseChineseNumber("两百"), 200);
  assert.equal(parseChineseNumber("五"), 5);
  assert.equal(parseChineseNumber("三杯"), null);
  assert.equal(parseChineseNumber(""), null);
});

test("arabic amounts with a unit", () => {
  assert.equal(parseAmount("午饭 35 块"), 3500);
  assert.equal(parseAmount("咖啡 12.5元"), 1250);
  assert.equal(parseAmount("¥35"), 3500);
  assert.equal(parseAmount("打车18块钱"), 1800);
});

test("12块5 is 12.50, not 12.00 (regression)", () => {
  assert.equal(parseAmount("奶茶 12块5"), 1250);
  assert.equal(findAmount("奶茶 12块5")?.cents, 1250);
  assert.equal(parseAmount("奶茶12块5毛"), 1250);
});

test("a trailing counter is a quantity, not jiao", () => {
  assert.equal(parseAmount("12块5个"), 1200);
  assert.equal(parseAmount("买了12块5杯"), 1200);
});

test("chinese amounts with a unit", () => {
  assert.equal(parseAmount("午饭三十五块"), 3500);
  assert.equal(parseAmount("奶茶十二块五"), 1250);
});

test("bare numbers use the last one", () => {
  assert.equal(parseAmount("打车 18"), 1800);
  assert.equal(parseAmount("3 杯奶茶 45"), 4500);
  assert.equal(parseAmount("没有数字"), null);
});

test("stripAmounts leaves a readable note", () => {
  assert.equal(stripAmounts("奶茶 12块5"), "奶茶");
  assert.equal(stripAmounts("昨天 午饭 35"), "午饭");
  assert.equal(stripAmounts("打车18元"), "打车");
});
