import axios from "axios";

const API_BASE = "http://localhost:5000/api";

export const api = axios.create({ baseURL: API_BASE });

export const getMenu = () => api.get("/menu").then((r) => r.data);

export const placeOrder = (items, customerName) =>
  api.post("/orders", { items, customerName }).then((r) => r.data);

export const verifyPayment = (payload) =>
  api.post("/verify-payment", payload).then((r) => r.data);

export const getAllOrders = () => api.get("/orders").then((r) => r.data);

export const updateOrderStatus = (id, orderStatus) =>
  api.patch(`/orders/${id}/status`, { orderStatus }).then((r) => r.data);
