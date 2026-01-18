const express = require("express");
const fs = require("fs");

const router = express.Router();
const DB_PATH = "./db.json";

router.post("/", (req, res) => {
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  const product = { id: Date.now(), ...req.body };

  db.products.push(product);
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

  res.status(201).json(product);
});

module.exports = router;
