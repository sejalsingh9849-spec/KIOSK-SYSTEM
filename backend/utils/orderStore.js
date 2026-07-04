const { v4: uuidv4 } = require("uuid");

// --- In-memory "database" -------------------------------------------------
// Beginner-friendly on purpose: everything lives in a JS array in RAM.
// It resets when the server restarts. Once you're comfortable, swap this
// file for a real database (MongoDB/Mongoose or SQLite) - the function
// signatures below (createOrder, getOrder, updateOrder, getAllOrders) are
// the "contract" the rest of the app relies on, so the rest of the code
// won't need to change much.
// ---------------------------------------------------------------------------

let orders = [];
let benchCounter = 100; // bench/token numbers start at 101

function createOrder({ items, customerName, totalAmount }) {
  const order = {
    id: uuidv4(),
    benchNumber: ++benchCounter,
    items, // [{ id, name, price, qty }]
    customerName: customerName?.trim() || "Guest",
    totalAmount,
    paymentStatus: "pending", // pending | paid | failed
    orderStatus: "awaiting_payment", // awaiting_payment | placed | preparing | ready | served
    razorpayOrderId: null,
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  return order;
}

function getOrder(id) {
  return orders.find((o) => o.id === id);
}

function updateOrder(id, updates) {
  const order = getOrder(id);
  if (!order) return null;
  Object.assign(order, updates);
  return order;
}

function getAllOrders() {
  // Most recent first
  return [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

module.exports = { createOrder, getOrder, updateOrder, getAllOrders };
