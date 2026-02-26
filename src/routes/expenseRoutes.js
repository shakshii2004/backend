import express from "express";
import Expense from "../models/Expense.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// CREATE EXPENSE
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { group: groupId, description, amount, splitBetween, paidBy } = req.body;

    // Membership check
    const GroupModel = (await import("../models/Group.js")).default;
    const group = await GroupModel.findById(groupId);
    if (!group || !group.members.map(m => m.toString()).includes(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to add expenses to this group" });
    }

    const expense = await Expense.create({
      group: groupId,
      description,
      amount,
      paidBy: paidBy || req.user.id,
      splitBetween
    });

    res.status(201).json(expense);
  } catch (err) {
    console.error("Error creating expense:", err);
    res.status(400).json({ message: err.message });
  }
});

// GET EXPENSES BY GROUP
router.get("/:groupId", authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.groupId;

    // Membership check
    const GroupModel = (await import("../models/Group.js")).default;
    const group = await GroupModel.findById(groupId);
    if (!group || !group.members.map(m => m.toString()).includes(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to view expenses for this group" });
    }

    const expenses = await Expense.find({
      group: groupId
    });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET ALL EXPENSES (Filtered by user's groups)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const GroupModel = (await import("../models/Group.js")).default;
    const userGroups = await GroupModel.find({ members: req.user.id });
    const userGroupIds = userGroups.map(g => g._id);

    const expenses = await Expense.find({
      group: { $in: userGroupIds }
    });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;