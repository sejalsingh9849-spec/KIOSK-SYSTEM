import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home.jsx";
import Kiosk from "./pages/Kiosk.jsx";
import Confirmation from "./pages/Confirmation.jsx";
import Counter from "./pages/Counter.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/kiosk" element={<Kiosk />} />
      <Route path="/confirmation" element={<Confirmation />} />
      <Route path="/counter" element={<Counter />} />
    </Routes>
  );
}
