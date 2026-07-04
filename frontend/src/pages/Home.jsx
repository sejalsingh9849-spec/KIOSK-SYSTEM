import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="home">
      <h1>QuickBite Kiosk System</h1>
      <p className="subtitle">Pick which screen you want to open.</p>
      <div className="home-links">
        <Link to="/kiosk" className="home-card">
          <span className="home-card-emoji">🧑‍🍳</span>
          <span className="home-card-title">Customer Kiosk</span>
          <span className="home-card-desc">Order &amp; pay — open this on the ordering machine</span>
        </Link>
        <Link to="/counter" className="home-card home-card-alt">
          <span className="home-card-emoji">📺</span>
          <span className="home-card-title">Counter Display</span>
          <span className="home-card-desc">Live order board — open this on the staff screen</span>
        </Link>
      </div>
    </div>
  );
}
