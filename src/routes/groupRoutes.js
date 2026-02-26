import express from "express";
import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/**
 * CREATE GROUP
 * Creator is automatically included in members
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, members } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Group name is required" });
    }

    const creatorId = req.user.id;

    // Ensure creator is included + remove duplicates
    const finalMembers = [
      ...new Set([creatorId, ...(members || [])])
    ];

    const group = new Group({
      name,
      members: finalMembers,
      createdBy: creatorId
    });

    await group.save();

    res.status(201).json(group);
  } catch (err) {
    console.error("Create Group Error:", err);
    res.status(500).json({ message: "Server error while creating group" });
  }
});

/**
 * GET USER GROUPS
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const groups = await Group.find({
      members: userId
    }).populate("members", "name email");

    res.json(groups);
  } catch (err) {
    console.error("Fetch Groups Error:", err);
    res.status(500).json({ message: "Server error while fetching groups" });
  }
});

/**
 * GET SINGLE GROUP
 */
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate("members", "name email");

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    res.json(group);
  } catch (err) {
    console.error("Fetch Group Error:", err);
    res.status(500).json({ message: "Server error while fetching group" });
  }
});

/**
 * ADD MEMBER TO GROUP
 */
router.put("/:id/add-member", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.body;

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Add without duplicates
    if (!group.members.includes(userId)) {
      group.members.push(userId);
    }

    await group.save();

    res.json(group);
  } catch (err) {
    console.error("Add Member Error:", err);
    res.status(500).json({ message: "Server error while adding member" });
  }
});

/**
 * EDIT GROUP NAME
 */
router.patch("/:id", authMiddleware, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || name.trim() === "") {
      return res.status(400).json({ message: "Group name is required" });
    }

    const group = await Group.findById(req.params.id);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Only creator or member? Usually members can rename too in simple apps, 
    // but let's stick to creator if we want to be strict, or just anyone in group.
    // Given the delete is creator-only, maybe rename is too?
    if (group.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    group.name = name;
    await group.save();

    res.json(group);
  } catch (err) {
    console.error("Edit Group Name Error:", err);
    res.status(500).json({ message: "Server error while renaming group" });
  }
});

/**
 * DELETE GROUP
 */
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Only creator can delete
    if (group.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Delete all expenses associated with this group
    await Expense.deleteMany({ group: req.params.id });

    await group.deleteOne();

    res.json({ message: "Group deleted successfully" });
  } catch (err) {
    console.error("Delete Group Error:", err);
    res.status(500).json({ message: "Server error while deleting group" });
  }
});

export default router;