import { useEffect, useState } from "react";
import { getAllOrders, updateOrderStatus } from "../api.js";
import { socket } from "../socket.js";

const COLUMNS = [
  { key: "awaiting_payment", title: "Awaiting Payment" },
  { key: "placed", title: "New Orders" },
  { key: "preparing", title: "Preparing" },
  { key: "ready", title: "Ready for Pickup" },
];

const NEXT_STATUS = { placed: "preparing", preparing: "ready", ready: "served" };
const NEXT_LABEL = { placed: "Start Preparing", preparing: "Mark Ready", ready: "Mark Served" };

export default function Counter() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    getAllOrders().then(setOrders);

    const upsert = (order) =>
      setOrders((prev) => {
        const exists = prev.some((o) => o.id === order.id);
        return exists ? prev.map((o) => (o.id === order.id ? order : o)) : [order, ...prev];
      });

    socket.on("new-order", upsert);
    socket.on("order-updated", upsert);
    return () => {
      socket.off("new-order", upsert);
      socket.off("order-updated", upsert);
    };
  }, []);

  const advance = async (order) => {
    const next = NEXT_STATUS[order.orderStatus];
    if (!next) return;
    await updateOrderStatus(order.id, next);
  };

  const visibleOrders = orders.filter((o) => o.orderStatus !== "served");

  return (
    <div className="counter">
      <h1 className="counter-title">Live Order Board</h1>
      <div className="board">
        {COLUMNS.map((col) => (
          <div className="board-column" key={col.key}>
            <h2 className="board-column-title">{col.title}</h2>
            <div className="board-column-body">
              {visibleOrders
                .filter((o) => o.orderStatus === col.key)
                .map((o) => (
                  <div className="order-card" key={o.id}>
                    <div className="order-card-header">
                      <span className="order-bench">#{o.benchNumber}</span>
                      <span className={`pay-badge pay-${o.paymentStatus}`}>{o.paymentStatus}</span>
                    </div>
                    <div className="order-name">{o.customerName}</div>
                    <ul className="order-items">
                      {o.items.map((i) => (
                        <li key={i.id}>
                          {i.qty} × {i.name}
                        </li>
                      ))}
                    </ul>
                    <div className="order-total">₹{o.totalAmount}</div>
                    {NEXT_STATUS[o.orderStatus] && (
                      <button className="advance-btn" onClick={() => advance(o)}>
                        {NEXT_LABEL[o.orderStatus]}
                      </button>
                    )}
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
