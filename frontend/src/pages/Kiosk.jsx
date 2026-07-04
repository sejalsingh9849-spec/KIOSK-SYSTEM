import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMenu, placeOrder, verifyPayment } from "../api.js";

export default function Kiosk() {
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({}); // { [itemId]: qty }
  const [customerName, setCustomerName] = useState("");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    getMenu().then(setMenu).catch(() => setError("Could not load menu. Is the backend running?"));
  }, []);

  const addToCart = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const removeFromCart = (id) =>
    setCart((c) => {
      const next = { ...c };
      if (!next[id]) return next;
      next[id] -= 1;
      if (next[id] <= 0) delete next[id];
      return next;
    });

  const cartItems = Object.entries(cart).map(([id, qty]) => {
    const item = menu.find((m) => m.id === Number(id));
    return { ...item, qty };
  });
  const total = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  const startCheckout = async () => {
    setError("");
    if (cartItems.length === 0) return;
    setPaying(true);
    try {
      const items = cartItems.map((i) => ({ id: i.id, qty: i.qty }));
      const order = await placeOrder(items, customerName);

      const options = {
        key: order.razorpayKeyId,
        amount: order.amount * 100,
        currency: "INR",
        name: "QuickBite",
        description: `Order for ${customerName || "Guest"}`,
        order_id: order.razorpayOrderId,
        handler: async (response) => {
          try {
            const result = await verifyPayment({
              orderId: order.orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            navigate("/confirmation", { state: { benchNumber: result.benchNumber } });
          } catch {
            setError("Payment verification failed. Please try again at the counter.");
          }
        },
        modal: { ondismiss: () => setPaying(false) },
        theme: { color: "#FF5A2C" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong placing your order.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="kiosk">
      <div className="kiosk-steps">
        <span className="step active">1. Choose food</span>
        <span className="step-divider">›</span>
        <span className={`step ${cartItems.length ? "active" : ""}`}>2. Review order</span>
        <span className="step-divider">›</span>
        <span className="step">3. Pay</span>
      </div>

      <h1 className="kiosk-title">What are you craving today?</h1>
      {error && <div className="error-banner">{error}</div>}

      <div className="menu-grid">
        {menu.map((item) => (
          <div className="menu-card" key={item.id}>
            <div className="menu-emoji">{item.emoji}</div>
            <div className="menu-name">{item.name}</div>
            <div className="menu-price">₹{item.price}</div>
            <div className="menu-controls">
              <button
                className="qty-btn"
                onClick={() => removeFromCart(item.id)}
                disabled={!cart[item.id]}
              >
                −
              </button>
              <span className="qty-value">{cart[item.id] || 0}</span>
              <button className="qty-btn qty-btn-add" onClick={() => addToCart(item.id)}>
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      {cartItems.length > 0 && (
        <div className="cart-bar">
          <div className="cart-summary">
            <strong>{cartItems.reduce((n, i) => n + i.qty, 0)} items</strong>
            <span>₹{total}</span>
          </div>
          <input
            className="name-input"
            placeholder="Your name (optional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <button className="pay-btn" onClick={startCheckout} disabled={paying}>
            {paying ? "Opening payment…" : `Pay ₹${total}`}
          </button>
        </div>
      )}
    </div>
  );
}
