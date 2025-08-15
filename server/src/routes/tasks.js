import express from "express";
import Task from "../models/Task.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

// Get all tasks (created by me OR assigned to me)
router.get("/", auth, async (req, res) => {
  const tasks = await Task.find({
    $or: [{ createdBy: req.user.id }, { assignee: req.user.id }]
  })
    .populate("assignee", "name email")
    .populate("createdBy", "name email")
    .sort({ updatedAt: -1 });
  res.json(tasks);
});

// Create task
router.post("/", auth, async (req, res) => {
  const { title, description, status, assignee, dueDate } = req.body;
  const task = await Task.create({ title, description, status, assignee, dueDate, createdBy: req.user.id });
  // Broadcast
  req.app.get("io").emit("task:created", task);
  res.status(201).json(task);
});

// Update task
router.put("/:id", auth, async (req, res) => {
  const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!updated) return res.status(404).json({ message: "Task not found" });
  req.app.get("io").emit("task:updated", updated);
  res.json(updated);
});

// Delete task
router.delete("/:id", auth, async (req, res) => {
  const deleted = await Task.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Task not found" });
  req.app.get("io").emit("task:deleted", { id: req.params.id });
  res.json({ success: true });
});

export default router;
