const express = require("express");
const fs = require("fs");

const router = express.Router();
const DB_PATH = "./db.json";

/**
 * CREATE ORDER
 */
router.post("/", (req, res) => {
  const { productId, quantity } = req.body;
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));

  const product = db.products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  if (product.stock === 0 || quantity > product.stock) {
    return res.status(400).json({ message: "Insufficient stock" });
  }

  const totalAmount = product.price * quantity;

  const order = {
    id: Date.now(),
    productId,
    quantity,
    totalAmount,
    status: "placed",
    createdAt: new Date().toISOString().split("T")[0]
  };

  product.stock -= quantity;
  db.orders.push(order);

  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  res.status(201).json(order);
});

/**
 * GET ALL ORDERS
 */
router.get("/", (req, res) => {
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  res.status(200).json(db.orders);
});

/**
 * CANCEL ORDER (SOFT DELETE)
 */
router.delete("/:orderId", (req, res) => {
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  const order = db.orders.find(o => o.id == req.params.orderId);

  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status === "cancelled")
    return res.status(400).json({ message: "Order already cancelled" });

  const today = new Date().toISOString().split("T")[0];
  if (order.createdAt !== today)
    return res.status(400).json({ message: "Cancellation not allowed" });

  order.status = "cancelled";

  const product = db.products.find(p => p.id === order.productId);
  product.stock += order.quantity;

  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  res.status(200).json(order);
});

/**
 * CHANGE ORDER STATUS
 */
router.patch("/change-status/:orderId", (req, res) => {
  const { status } = req.body;
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  const order = db.orders.find(o => o.id == req.params.orderId);

  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status === "cancelled" || order.status === "delivered") {
    return res.status(400).json({ message: "Status change not allowed" });
  }

  const flow = ["placed", "shipped", "delivered"];
  const currentIndex = flow.indexOf(order.status);
  if (flow[currentIndex + 1] !== status) {
    return res.status(400).json({ message: "Invalid status flow" });
  }

  order.status = status;
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  res.status(200).json(order);
});

module.exports = router;
