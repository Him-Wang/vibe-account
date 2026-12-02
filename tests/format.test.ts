import assert from "node:assert/strict";
import { test } from "node:test";
import { currentMonth, formatFen, shiftMonth, yuanToFen, fenToYuan } from "../src/lib/format.ts";

test("shiftMonth crosses year boundaries", () => {
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-06", 0), "2026-06");
  assert.equal(shiftMonth("2026-03", -14), "2025-01");
});

test("yuan <-> fen round trips without float drift", () => {
  assert.equal(yuanToFen(12.5), 1250);
  assert.equal(yuanToFen(0.1), 10);
  assert.equal(yuanToFen(19.99), 1999);
  assert.equal(fenToYuan(1250), 12.5);
  assert.equal(yuanToFen(Number.NaN), 0);
});

test("formatFen always shows two decimals", () => {
  assert.equal(formatFen(1250), "12.50");
  assert.equal(formatFen(3500), "35.00");
  assert.equal(formatFen(0), "0.00");
});

test("currentMonth is YYYY-MM", () => {
  assert.match(currentMonth(), /^\d{4}-\d{2}$/);
});
