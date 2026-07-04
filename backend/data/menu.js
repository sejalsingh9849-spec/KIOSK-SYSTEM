// This is our "menu database". In a real project you'd store this in
// a proper database (MongoDB / PostgreSQL / MySQL). Keeping it as a plain
// array keeps this project beginner-friendly - swap it out later.

const MENU = [
  { id: 1, name: "Classic Burger", price: 149, category: "Burgers", emoji: "🍔" },
  { id: 2, name: "Double Cheese Burger", price: 199, category: "Burgers", emoji: "🍔" },
  { id: 3, name: "Veg Wrap", price: 139, category: "Burgers", emoji: "🌯" },
  { id: 4, name: "French Fries", price: 99, category: "Sides", emoji: "🍟" },
  { id: 5, name: "Chicken Nuggets (6pc)", price: 159, category: "Sides", emoji: "🍗" },
  { id: 6, name: "Coke", price: 59, category: "Beverages", emoji: "🥤" },
  { id: 7, name: "Cold Coffee", price: 89, category: "Beverages", emoji: "🧋" },
  { id: 8, name: "Ice Cream Sundae", price: 119, category: "Desserts", emoji: "🍨" },
];

module.exports = MENU;
