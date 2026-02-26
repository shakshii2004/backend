import express from "express";
import Expense from "../models/Expense.js";
import Group from "../models/Group.js";
import User from "../models/User.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { calculateSettlements } from "../utils/settlementEngine.js";

const router = express.Router();

router.get("/:groupId", authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.groupId;

    const expenses = await Expense.find({ group: groupId });
    const group = await Group.findById(groupId);

    if (!group) return res.status(404).json({ message: "Group not found" });

    // Membership check
    if (!group.members.map(m => m.toString()).includes(req.user.id)) {
      return res.status(403).json({ message: "Not authorized to view settlements for this group" });
    }

    const settlementsRaw = calculateSettlements(
      expenses,
      group.members.map((m) => m.toString())
    );

    // Identify all unique user IDs involved in these settlements
    const userIds = new Set();
    settlementsRaw.forEach(s => {
      userIds.add(s.from);
      userIds.add(s.to);
    });

    // Fetch names for ALL involved users
    const users = await User.find({
      _id: { $in: Array.from(userIds) }
    });

    const userMap = {};
    users.forEach((u) => {
      userMap[u._id.toString()] = u.name;
    });

    const settlements = settlementsRaw.map((s) => ({
      from: userMap[s.from] || `User (${s.from.slice(-4)})`,
      to: userMap[s.to] || `User (${s.to.slice(-4)})`,
      fromId: s.from,
      toId: s.to,
      amount: s.amount
    }));

    res.json(settlements);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// Implementation for Confirm Settle
router.post("/settle", authMiddleware, async (req, res) => {
  try {
    const { groupId, fromId, toId, amount } = req.body;

    // Create a special expense representing the settlement
    // To settle "A owes B $100", A pays B $100.
    // In our model, this means fromId paid amount, and it's split with toId (100% share)
    const settlementExpense = await Expense.create({
      group: groupId,
      description: "Settlement Payment",
      amount: amount,
      paidBy: fromId,
      splitBetween: [
        { user: toId, share: amount }
      ]
    });

    res.status(201).json(settlementExpense);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

export default router;