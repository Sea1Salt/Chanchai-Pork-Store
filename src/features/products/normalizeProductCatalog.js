import {
  getProductImageKey,
  getProductImageUrl,
} from "./catalog.js";
import { uniqueById } from "../../domain/pos.js";

export function normalizeProductCatalog(rows = []) {
  return uniqueById(Array.isArray(rows) ? rows : [])
    .map((product) => {
      const id = String(product.id || "");
      const active = product.active !== false && String(product.active).toLowerCase() !== "false";
      const name = String(product.name || "");
      const category = String(product.category ?? "");
      return {
        ...product,
        id,
        name,
        category,
        price: Number(product.price ?? 0),
        active,
        imageKey: product.imageKey || getProductImageKey(name, category),
        imageUrl: product.imageUrl || getProductImageUrl(name, category),
      };
    });
}
