import assert from "node:assert/strict";
import test from "node:test";
import { assertStockAvailable } from "./order-stock.js";

test("zero-stock products cannot be ordered", () => {
  assert.throws(
    () => assertStockAvailable({ name: "Product", stock: 0 }, 1),
    (error) => error.status === 409 && error.message.includes("Out of stock"),
  );
});

test("orders cannot request more units than available stock", () => {
  assert.throws(
    () => assertStockAvailable({ name: "Product", stock: 2 }, 3),
    (error) => error.status === 409 && error.message.includes("Only 2 unit(s) available"),
  );
});

test("an order matching the available stock is allowed", () => {
  assert.doesNotThrow(() => assertStockAvailable({ name: "Product", stock: 2 }, 2));
});