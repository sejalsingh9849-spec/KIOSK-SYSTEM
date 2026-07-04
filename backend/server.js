require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");
const Razorpay = require("razorpay");

const MENU = require("./data/menu");
const { createOrder, getOrder, updateOrder, getAllOrders } = require("./utils/orderStore");

const app = express();
const server = http.createServer(app);
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const io = new Server(server, {
  cors: { origin: FRONTEND_URL, methods: ["GET", "POST", "PATCH"] },
});

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

// Razorpay client (TEST mode keys go in backend/.env)
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ---------------------------------------------------------------------------
// GET /api/menu - list everything the kiosk can order
// ---------------------------------------------------------------------------
app.get("/api/menu", (req, res) => {
  res.json(MENU);
});

// ---------------------------------------------------------------------------
// POST /api/orders - customer confirms cart at the kiosk
// body: { items: [{ id, qty }], customerName }
// We recompute the price SERVER-SIDE from the menu so a customer can't
// tamper with prices from the browser.
// ---------------------------------------------------------------------------
app.post("/api/orders", async (req, res) => {
  try {
    const { items, customerName } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Cart is empty" });
    }

    const enrichedItems = items.map(({ id, qty }) => {
      const menuItem = MENU.find((m) => m.id === id);
      if (!menuItem) throw new Error(`Unknown menu item id ${id}`);
      return { id, name: menuItem.name, price: menuItem.price, qty };
    });

    const totalAmount = enrichedItems.reduce((sum, i) => sum + i.price * i.qty, 0);

    const order = createOrder({ items: enrichedItems, customerName, totalAmount });

    // Create a matching order on Razorpay's side (amount is in paise)
    const razorpayOrder = await razorpay.orders.create({
      amount: totalAmount * 100,
      currency: "INR",
      receipt: order.id,
    });
    updateOrder(order.id, { razorpayOrderId: razorpayOrder.id });

    // Let the counter display know a new order has come in (payment pending)
    io.emit("new-order", getOrder(order.id));

    res.json({
      orderId: order.id,
      benchNumber: order.benchNumber,
      amount: totalAmount,
      razorpayOrderId: razorpayOrder.id,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || "Could not create order" });
  }
});

// ---------------------------------------------------------------------------
// POST /api/verify-payment - called by the kiosk after Razorpay Checkout
// closes successfully. We verify the signature so we KNOW the payment is
// genuine before marking the order as paid.
// ---------------------------------------------------------------------------
app.post("/api/verify-payment", (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const order = getOrder(orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });

  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const isValid = expectedSignature === razorpay_signature;

  if (!isValid) {
    updateOrder(orderId, { paymentStatus: "failed" });
    io.emit("order-updated", getOrder(orderId));
    return res.status(400).json({ verified: false, error: "Signature mismatch" });
  }

  const updated = updateOrder(orderId, {
    paymentStatus: "paid",
    orderStatus: "placed",
  });
  io.emit("order-updated", updated);

  res.json({ verified: true, benchNumber: updated.benchNumber });
});

// ---------------------------------------------------------------------------
// GET /api/orders - counter display loads the current board on refresh
// ---------------------------------------------------------------------------
app.get("/api/orders", (req, res) => {
  res.json(getAllOrders());
});

// ---------------------------------------------------------------------------
// PATCH /api/orders/:id/status - kitchen/counter staff advance an order
// body: { orderStatus: "preparing" | "ready" | "served" }
// ---------------------------------------------------------------------------
app.patch("/api/orders/:id/status", (req, res) => {
  const { orderStatus } = req.body;
  const valid = ["preparing", "ready", "served"];
  if (!valid.includes(orderStatus)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  const updated = updateOrder(req.params.id, { orderStatus });
  if (!updated) return res.status(404).json({ error: "Order not found" });

  io.emit("order-updated", updated);
  res.json(updated);
});

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Kiosk backend running on http://localhost:${PORT}`);
});
