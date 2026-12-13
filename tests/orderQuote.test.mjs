import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildOrderQuote,
  isValidPrice,
  nextVersionTag,
} from "../src/lib/orderQuote.ts";
import {
  INITIAL_ORDERS,
  INITIAL_RELEASES,
  INITIAL_REQUESTS,
  INITIAL_WAREHOUSE,
} from "../src/data/mockData.ts";

const release = INITIAL_RELEASES[0];
const request = INITIAL_REQUESTS.find((r) => r.id === release.requestId);
const quote = (overrides = {}) =>
  buildOrderQuote({
    release,
    request,
    warehouse: INITIAL_WAREHOUSE,
    orders: INITIAL_ORDERS,
    ...overrides,
  });
const orderFrom = (q, shippingStatus = "in_transit") => ({
  ...INITIAL_ORDERS[0],
  id: "ORD-TEST",
  requestId: q.requestId,
  versionTag: q.versionTag,
  items: q.items,
  designBalanceDue: q.designBalanceDue,
  shippingStatus,
});

test("the quote follows the warehouse price", () => {
  const warehouse = INITIAL_WAREHOUSE.map((w) =>
    w.sku === "SKU-TANK-R25" ? { ...w, unitPrice: 99000000 } : w
  );
  const q = quote({ warehouse });
  const tank = q.items.find((i) => i.sku === "SKU-TANK-R25");
  assert.equal(tank.unitPrice, 99000000);
  assert.equal(
    q.totalAmount,
    q.designBalanceDue + q.items.reduce((s, i) => s + i.qty * i.unitPrice, 0)
  );
  assert.equal(q.totalAmount - quote().totalAmount, 2 * (99000000 - 14500000));
});

test("ordering the same version again costs nothing", () => {
  const again = quote({ orders: [orderFrom(quote()), ...INITIAL_ORDERS] });
  assert.deepEqual(again.items, []);
  assert.equal(again.totalAmount, 0);
});

test("a cancelled order can be placed again", () => {
  const q = quote();
  const again = quote({ orders: [orderFrom(q, "cancelled"), ...INITIAL_ORDERS] });
  assert.equal(again.totalAmount, q.totalAmount);
});

test("a restocked item can be ordered without paying the design fee twice", () => {
  const orders = [orderFrom(quote()), ...INITIAL_ORDERS];
  const warehouse = INITIAL_WAREHOUSE.map((w) =>
    w.sku === "SKU-OXY-800" ? { ...w, stockQty: 10 } : w
  );
  const q = quote({ orders, warehouse });
  assert.deepEqual(q.items.map((i) => i.sku), ["SKU-OXY-800"]);
  assert.equal(q.designBalanceDue, 0);
});

test("prices must be positive whole numbers", () => {
  assert.ok(isValidPrice(1));
  for (const bad of [0, -5000000, 1.5, NaN, Infinity]) {
    assert.ok(!isValidPrice(bad), String(bad));
  }
});

test("version tags continue within a request", () => {
  assert.equal(nextVersionTag(INITIAL_RELEASES, release.requestId), "A3");
  assert.equal(nextVersionTag(INITIAL_RELEASES, "REQ-NEW"), "A1");
});

test("sample orders add up", () => {
  for (const o of INITIAL_ORDERS) {
    const parts = o.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    assert.equal(o.componentsTotal, parts, o.id);
    assert.equal(o.totalAmount, parts + o.designBalanceDue, o.id);
  }
});

test("a hidden product is not offered to the customer", async () => {
  const { buildOrderQuote } = await import("../src/lib/orderQuote.ts");
  const { INITIAL_RELEASES, INITIAL_WAREHOUSE, INITIAL_REQUESTS } = await import(
    "../src/data/mockData.ts"
  );
  const release = INITIAL_RELEASES[INITIAL_RELEASES.length - 1];
  const sku = release.snapshotModel.equipments[0].sku;
  const warehouse = INITIAL_WAREHOUSE.map((w) =>
    w.sku === sku ? { ...w, hidden: true, stockQty: 50 } : w
  );
  const quote = buildOrderQuote({
    release,
    request: INITIAL_REQUESTS.find((r) => r.id === release.requestId),
    warehouse,
    orders: [],
  });
  const line = quote.lines.find((l) => l.sku === sku);
  assert.equal(line.status, "hidden");
  assert.equal(line.selected, false);
  assert.ok(!quote.items.some((i) => i.sku === sku));
});
