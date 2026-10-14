import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProductCatalog } from "./normalizeProductCatalog.js";

test("authoritative empty SQL catalog stays empty", () => {
  assert.deepEqual(normalizeProductCatalog([]), []);
  assert.deepEqual(normalizeProductCatalog(), []);
  assert.deepEqual(normalizeProductCatalog(null), []);
});

test("authoritative catalog preserves server fields, including a zero price", () => {
  const [product] = normalizeProductCatalog([{
    id: "P001",
    name: "ชื่อจาก SQL",
    category: "other",
    price: 0,
    active: true,
  }]);

  assert.equal(product.name, "ชื่อจาก SQL");
  assert.equal(product.category, "other");
  assert.equal(product.price, 0);
  assert.equal(product.active, true);
  assert.ok(product.imageKey);
  assert.equal(normalizeProductCatalog([product]).length, 1);
});

test("authoritative catalog retains inactive state without synthetic defaults", () => {
  const products = normalizeProductCatalog([{
    id: "P001", name: "สามชั้น", category: "primary", price: 0, active: false,
  }]);
  assert.equal(products.length, 1);
  assert.equal(products[0].active, false);
  assert.equal(products.filter((product) => product.active).length, 0);
});

test("authoritative catalog does not hide a server-managed legacy ID", () => {
  const products = normalizeProductCatalog([{
    id: "P007", name: "SQL-managed product", category: "other", price: 10, active: true,
  }]);
  assert.equal(products.length, 1);
  assert.equal(products[0].id, "P007");
});

test("server catalog keeps explicit images and string inactive flags", () => {
  const [product] = normalizeProductCatalog([{
    id: "SQL-ITEM", name: "สินค้า", category: "", price: "12.5", active: "false",
    imageKey: "custom", imageUrl: "/custom.webp",
  }]);
  assert.equal(product.category, "");
  assert.equal(product.price, 12.5);
  assert.equal(product.active, false);
  assert.equal(product.imageKey, "custom");
  assert.equal(product.imageUrl, "/custom.webp");
});

test("price management uses only returned rows without catalog flag", () => {
  const products = normalizeProductCatalog([{ id: "P001", name: "สามชั้น", price: 190 }]);
  assert.equal(products.length, 1);
  assert.equal(products[0].price, 190);
});
