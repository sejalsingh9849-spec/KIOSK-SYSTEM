# QuickBite — Self-Service Food Kiosk System

A McDonald's-style ordering system built from scratch:

- **Customer Kiosk** — browse the menu, build a cart, pay, get a bench/token number
- **Counter Display** — a live board (updates instantly, no refresh) showing every order,
  its payment status, and its kitchen status
- **Backend API** — menu, orders, Razorpay payment verification, real-time updates

---

## 1. How it works (architecture)

```
┌────────────────┐        REST API (menu, orders)        ┌──────────────────┐
│  Customer       │ ─────────────────────────────────────▶│                  │
│  Kiosk (React)  │◀───────────────────────────────────── │  Backend         │
└────────────────┘        Razorpay payment + verify        │  (Node/Express   │
                                                             │   + Socket.io)   │
┌────────────────┐        Live updates over WebSocket       │                  │
│  Counter        │◀─────────────────────────────────────── │                  │
│  Display (React)│ ─────────────────────────────────────▶ └──────────────────┘
└────────────────┘        Advance order status (PATCH)
```

**Flow:**
1. Customer adds items on the Kiosk → total is calculated.
2. Kiosk sends the cart to the backend, which creates an **order** (status: `awaiting_payment`)
   and a matching **Razorpay order**. The counter display immediately shows it as "Awaiting Payment".
3. Razorpay's checkout popup opens on the kiosk. Customer pays (test card, no real money).
4. Razorpay confirms the payment to the kiosk, which sends the payment details to the backend.
   The backend **verifies the signature** (this is the step that proves the payment is real and
   not faked from the browser) and marks the order `paid`.
5. The backend broadcasts the update over **Socket.io**, so the Counter Display updates
   instantly — no polling, no refresh.
6. Customer sees their **bench/token number** on screen and goes to sit down.
7. Kitchen staff click through the order's lifecycle on the Counter Display:
   `New Orders → Preparing → Ready for Pickup → Served`.

**Why this stack (good for a beginner, but production-shaped):**
- **React + Vite** — fast dev server, most commonly taught frontend today.
- **Node/Express** — same language (JavaScript) on both frontend and backend, so you don't
  have to context-switch languages while learning.
- **Socket.io** — real-time updates are the trickiest new concept here; Socket.io hides the
  complexity of raw WebSockets.
- **In-memory data store** (`backend/utils/orderStore.js`) — no database setup required to get
  started. It's written with clean function boundaries so you can swap it for MongoDB/SQLite
  later without touching the rest of the app (see "Leveling up" below).
- **Razorpay Test Mode** — India-friendly, free, gives you real payment-gateway experience
  (order creation + signature verification) with zero real money involved.

---

## 2. Project structure

```
kiosk-system/
├── backend/
│   ├── data/menu.js          → the menu (edit this to change food items/prices)
│   ├── utils/orderStore.js   → in-memory "database" of orders
│   ├── server.js             → all API routes + Socket.io + Razorpay logic
│   ├── .env.example          → copy to .env and fill in your keys
│   └── package.json
└── frontend/
    ├── src/pages/Home.jsx         → landing page with 2 links
    ├── src/pages/Kiosk.jsx        → customer ordering screen
    ├── src/pages/Confirmation.jsx → "here's your bench number" screen
    ├── src/pages/Counter.jsx      → staff live order board
    ├── src/api.js                 → REST calls to the backend
    ├── src/socket.js              → real-time connection to the backend
    ├── src/index.css              → all styling
    └── package.json
```

---

## 3. Prerequisites

- **Node.js** (v18 or later) — download from https://nodejs.org (installing this also installs `npm`)
- A free **Razorpay** account in **Test Mode** — https://dashboard.razorpay.com/signup
- A code editor — VS Code is recommended

Check Node is installed:
```bash
node -v
npm -v
```

---

## 4. Get your Razorpay test keys

1. Sign up / log in at https://dashboard.razorpay.com
2. Make sure the toggle in the top bar is set to **Test Mode** (important — never use live
   keys while developing).
3. Go to **Settings → API Keys → Generate Test Key**.
4. Copy the **Key ID** (starts with `rzp_test_`) and **Key Secret**.

You do **not** need to link a bank account or complete KYC to use test mode.

---

## 5. Running the backend

```bash
cd kiosk-system/backend
npm install
cp .env.example .env
```

Now open `.env` and paste in your Razorpay keys:
```
RAZORPAY_KEY_ID=rzp_test_yourkeyhere
RAZORPAY_KEY_SECRET=yoursecrethere
```

Start the server:
```bash
npm start
```

You should see:
```
Kiosk backend running on http://localhost:5000
```

Leave this terminal running.

---

## 6. Running the frontend

Open a **new terminal** (keep the backend running in the first one):

```bash
cd kiosk-system/frontend
npm install
npm run dev
```

You should see something like:
```
Local:   http://localhost:5173/
```

Open that URL in your browser.

---

## 7. Try it out

1. On the **Home** page, open **Customer Kiosk** in one browser tab.
2. Open **Counter Display** in a second tab (or, even better, on a second device/monitor —
   that's exactly how a real restaurant would run it).
3. On the Kiosk: add a few items, enter a name, tap **Pay**.
4. Razorpay's checkout window opens. Use one of Razorpay's official test cards, e.g.:
   - Card number: `4111 1111 1111 1111`
   - Any future expiry date, any CVV, any name
   - (Full list of test payment methods: https://razorpay.com/docs/payments/payments/test-card-upi-details/)
5. Watch the Counter Display tab — the order appears **instantly**, no refresh needed.
6. On the Kiosk, you'll land on the Confirmation screen with your **bench number**.
7. Back on the Counter Display, click **Start Preparing → Mark Ready → Mark Served** to move
   the order through its lifecycle.

---

## 8. Common issues

| Problem | Fix |
|---|---|
| Kiosk shows "Could not load menu" | Backend isn't running, or is on a different port than 5000 |
| Razorpay popup doesn't open | Check the browser console — usually a wrong/missing `RAZORPAY_KEY_ID` |
| "Signature mismatch" after payment | `RAZORPAY_KEY_SECRET` in `.env` doesn't match the key that created the order — regenerate both keys together and restart the backend |
| Counter Display doesn't update live | Backend and frontend must both be running; check the browser console for a Socket.io connection error |
| CORS error in console | Make sure the frontend is running on port 5173 (default), or update `FRONTEND_URL` in `backend/.env` to match |

---

## 9. Leveling up (suggested next steps, roughly in order)

1. **Persist orders** — swap `backend/utils/orderStore.js` for SQLite (`better-sqlite3`, no
   server to install) or MongoDB Atlas (free tier). Keep the same function names
   (`createOrder`, `getOrder`, `updateOrder`, `getAllOrders`) so nothing else has to change.
2. **Order history / receipts** — add a `GET /api/orders/:id/receipt` route.
3. **Admin menu editor** — a simple page to add/edit/remove menu items instead of hardcoding them.
4. **Kitchen ticket printing** — many real POS systems print a slip when `orderStatus` becomes `placed`.
5. **Authentication** — add a login for the Counter Display so random people can't access it.
6. **Deploy it** — backend on Render/Railway, frontend on Vercel/Netlify. You'll need to update
   the hardcoded `http://localhost:5000` URLs in `frontend/src/api.js` and `socket.js` to your
   deployed backend URL, and set `FRONTEND_URL` in the backend's environment variables.
7. **Go live with Razorpay** — once you're ready for real payments, complete KYC in the
   Razorpay dashboard and swap in live keys (never commit real keys to Git).

---

## 10. A note on security for this learning project

- Prices are always recalculated **server-side** from `menu.js`, never trusted from the browser —
  this stops someone from editing the page to pay less.
- Payments are only marked `paid` after the backend verifies Razorpay's cryptographic signature —
  never trust a "success" message from the frontend alone.
- Don't commit your real `.env` file to Git — `.env.example` is there so collaborators know what
  variables to set without seeing your actual keys.
