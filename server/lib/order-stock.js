export class StockConflictError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.name = "StockConflictError";
    this.status = status;
  }
}

export function parseOrderItems(rawItems) {
  if (rawItems == null || rawItems === "") return [];
  if (Array.isArray(rawItems)) return rawItems;
  if (typeof rawItems !== "string") {
    throw new StockConflictError("Order items are invalid / ऑर्डर की जानकारी सही नहीं है।", 400);
  }
  try {
    const parsed = JSON.parse(rawItems);
    if (Array.isArray(parsed)) return parsed;
  } catch { /* report a consistent validation error below */ }
  throw new StockConflictError("Order items are invalid / ऑर्डर की जानकारी सही नहीं है।", 400);
}

export function assertStockAvailable(product, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new StockConflictError("Order quantity must be at least 1 / मात्रा कम से कम 1 होनी चाहिए।", 400);
  }

  if (product.stock == null) return;
  const available = Number(product.stock);
  const name = product.name || "This product / यह उत्पाद";

  if (!Number.isFinite(available) || available <= 0) {
    throw new StockConflictError(`Out of stock / स्टॉक खत्म: ${name}.`);
  }
  if (quantity > available) {
    throw new StockConflictError(`Only ${available} unit(s) available / केवल ${available} उपलब्ध: ${name}.`);
  }
}

function collectStockRequirements(items, allowCustomItems) {
  const requirements = new Map();
  for (const item of items) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new StockConflictError("Order items are invalid / ऑर्डर की जानकारी सही नहीं है।", 400);
    }
    const productId = item.product_id || item.id;
    if (!productId) {
      if (allowCustomItems) continue;
      throw new StockConflictError("Select a product for every order item / हर आइटम के लिए उत्पाद चुनें।", 400);
    }
    const quantity = Number(item.quantity ?? item.qty);
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new StockConflictError("Order quantity must be at least 1 / मात्रा कम से कम 1 होनी चाहिए।", 400);
    }
    const previous = requirements.get(String(productId));
    requirements.set(String(productId), {
      id: String(productId),
      quantity: (previous?.quantity || 0) + quantity,
    });
  }
  return [...requirements.values()];
}

export async function reserveOrderStock(conn, rawItems, { allowCustomItems = false } = {}) {
  const items = parseOrderItems(rawItems);
  const requirements = collectStockRequirements(items, allowCustomItems);

  for (const requirement of requirements) {
    const [products] = await conn.execute(
      "SELECT id, name, stock FROM products WHERE id=? FOR UPDATE",
      [requirement.id],
    );
    const product = products[0];
    if (!product) {
      throw new StockConflictError("A product in this order is no longer available / ऑर्डर का एक उत्पाद अब उपलब्ध नहीं है।");
    }

    assertStockAvailable(product, requirement.quantity);
    if (product.stock == null) continue;

    const [result] = await conn.execute(
      "UPDATE products SET stock=stock-? WHERE id=? AND stock>=?",
      [requirement.quantity, requirement.id, requirement.quantity],
    );
    if (result.affectedRows !== 1) {
      throw new StockConflictError("Stock changed during checkout. Refresh your cart / स्टॉक बदल गया है, कार्ट फिर से खोलें।");
    }
  }

  return items;
}