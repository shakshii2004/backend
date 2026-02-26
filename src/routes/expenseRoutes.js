import express from "express";
import Expense from "../models/Expense.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// CREATE EXPENSE
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { group, description, amount, splitBetween, paidBy } = req.body;

    const expense = await Expense.create({
      group,
      description,
      amount,
      paidBy: paidBy || req.user.id, // Use provided paidBy or fallback to authenticated user
      splitBetween
    });

    res.status(201).json(expense);
  } catch (err) {
    console.error("Error creating expense:", err);
    res.status(400).json({ message: err.message });
  }
});

// GET EXPENSES BY GROUP
router.get("/:groupId", async (req, res) => {
  try {
    const expenses = await Expense.find({
      group: req.params.groupId
    });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET ALL EXPENSES
router.get("/", authMiddleware, async (req, res) => {
  try {
    const expenses = await Expense.find();
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;