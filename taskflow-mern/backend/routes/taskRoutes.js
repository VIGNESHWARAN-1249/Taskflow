import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import auth from "../middleware/auth.js";

const router = Router();
router.use(auth);

const statuses = ["Pending", "In Progress", "Completed"];
const priorities = ["Low", "Medium", "High"];

router.get("/", async (req, res, next) => {
  try {
    const filter = { user: req.userId };
    if (req.query.status && statuses.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.priority && priorities.includes(req.query.priority)) filter.priority = req.query.priority;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } }
      ];
    }
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();
    if (!title) return res.status(400).json({ message: "Task title is required." });
    if (title.length > 120) return res.status(400).json({ message: "Title cannot exceed 120 characters." });

    const status = statuses.includes(req.body.status) ? req.body.status : "Pending";
    const priority = priorities.includes(req.body.priority) ? req.body.priority : "Medium";
    const dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
    if (dueDate && Number.isNaN(dueDate.getTime())) return res.status(400).json({ message: "Invalid due date." });

    const task = await Task.create({
      user: req.userId, title,
      description: String(req.body.description || "").trim(),
      status, priority, dueDate
    });
    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const updates = {};
    if ("title" in req.body) {
      updates.title = String(req.body.title || "").trim();
      if (!updates.title) return res.status(400).json({ message: "Task title cannot be empty." });
      if (updates.title.length > 120) return res.status(400).json({ message: "Title cannot exceed 120 characters." });
    }
    if ("description" in req.body) updates.description = String(req.body.description || "").trim();
    if ("status" in req.body) {
      if (!statuses.includes(req.body.status)) return res.status(400).json({ message: "Invalid task status." });
      updates.status = req.body.status;
    }
    if ("priority" in req.body) {
      if (!priorities.includes(req.body.priority)) return res.status(400).json({ message: "Invalid priority." });
      updates.priority = req.body.priority;
    }
    if ("dueDate" in req.body) {
      updates.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
      if (updates.dueDate && Number.isNaN(updates.dueDate.getTime())) return res.status(400).json({ message: "Invalid due date." });
    }
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ task });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted successfully." });
  } catch (error) {
    next(error);
  }
});

export default router;
