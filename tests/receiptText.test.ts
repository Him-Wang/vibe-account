import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeDate, parseItemLine, parseReceiptText, tidyName } from "../src/lib/receiptText.ts";

test("tidyName glues spaces out of Chinese runs", () => {
  assert.equal(tidyName("美 式 咖 啡"), "美式咖啡");
  assert.equal(tidyName("拿 铁"), "拿铁");
  assert.equal(tidyName("  纸巾 "), "纸巾");
});

test("parseItemLine reads the qty x unit format", () => {
  const item = parseItemLine("美式咖啡 1 x 22.00 22.00");
  assert.ok(item);
  assert.equal(item?.name, "美式咖啡");
  assert.equal(item?.qty, 1);
  // Every money field in the app is in cents.
  assert.equal(item?.unitPrice, 2200);
  assert.equal(item?.amount, 2200);
});

test("parseItemLine reads the plain name + price format", () => {
  const item = parseItemLine("奶茶 15.00");
  assert.ok(item);
  assert.equal(item?.name, "奶茶");
  assert.equal(item?.amount, 1500);
});

test("parseItemLine ignores totals and phone numbers", () => {
  assert.equal(parseItemLine("合计 50.00"), null);
  assert.equal(parseItemLine("电话 13800138000"), null);
  assert.equal(parseItemLine("TOTAL 50.00"), null);
});

test("parseReceiptText builds a parsed result", () => {
  const result = parseReceiptText(
    ["街角咖啡", "美式咖啡 1 x 22.00 22.00", "拿铁 1 x 28.00 28.00", "合计 50.00"].join("\n"),
    96, // tesseract reports confidence on a 0-100 scale
    "local-ocr"
  );
  assert.equal(result.provider, "local-ocr");
  assert.equal(result.confidence, 0.96);
  assert.equal(result.parsed.items.length, 2);
  assert.equal(result.parsed.totalAmount, 5000);
});

test("parseReceiptText falls back to the total when no item line parses", () => {
  const result = parseReceiptText("某店\n合计 12.50", 0, "local-ocr");
  assert.equal(result.parsed.items.length, 1);
  assert.equal(result.parsed.totalAmount, 1250);
});

test("parseReceiptText rejects a receipt with no amount", () => {
  assert.throws(() => parseReceiptText("只有一行字", 0, "local-ocr"), /没在小票上读到金额/);
});

test("normalizeDate keeps ISO dates and repairs dotted ones", () => {
  assert.equal(normalizeDate("2026-03-05", "2026-12-02"), "2026-03-05");
  assert.equal(normalizeDate("2026年3月5日", "2026-12-02"), "2026-03-05");
  assert.equal(normalizeDate("3月5日", "2026-12-02"), "2026-03-05");
  assert.equal(normalizeDate("没有日期", "2026-12-02"), "2026-12-02");
});
