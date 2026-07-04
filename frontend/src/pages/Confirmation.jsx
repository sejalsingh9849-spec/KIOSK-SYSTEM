import { useLocation, useNavigate } from "react-router-dom";

export default function Confirmation() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const benchNumber = state?.benchNumber;

  if (!benchNumber) {
    return (
      <div className="confirmation">
        <p>No recent order found.</p>
        <button className="pay-btn" onClick={() => navigate("/kiosk")}>Back to Kiosk</button>
      </div>
    );
  }

  return (
    <div className="confirmation">
      <div className="confirmation-check">✓</div>
      <h1>Payment successful!</h1>
      <p>Your bench number is</p>
      <div className="bench-number">{benchNumber}</div>
      <p className="confirmation-note">
        Please take a seat — we'll call your number when your order is ready.
      </p>
      <button className="pay-btn" onClick={() => navigate("/kiosk")}>
        Place another order
      </button>
    </div>
  );
}
