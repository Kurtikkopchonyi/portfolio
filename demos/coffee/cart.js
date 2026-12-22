(function (root) {
  "use strict";
  function createCart(menu) {
    const quantities = new Map();
    const products = new Map(menu.map(product => [product.id, product]));
    function set(id, quantity) {
      if (!products.has(id) || !Number.isInteger(quantity)) return false;
      if (quantity <= 0) quantities.delete(id);
      else quantities.set(id, Math.min(20, quantity));
      return true;
    }
    function add(id, quantity = 1) {
      if (!Number.isInteger(quantity) || quantity < 1) return false;
      return set(id, (quantities.get(id) || 0) + quantity);
    }
    function snapshot() {
      const items = [...quantities].map(([id, quantity]) => ({ product: products.get(id), quantity }));
      return {
        items,
        count: items.reduce((sum, item) => sum + item.quantity, 0),
        total: items.reduce((sum, item) => sum + item.quantity * item.product.price, 0),
        minutes: items.length ? Math.max(...items.map(item => item.product.minutes)) : 0
      };
    }
    return { add, set, remove: id => set(id, 0), clear: () => quantities.clear(), snapshot };
  }
  const api = { createCart };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CartStore = api;
})(globalThis);
