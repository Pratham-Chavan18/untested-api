const express = require('express');
const router = express.Router();
const taskService = require('../services/taskService');

// List all tasks (with optional status filter and pagination)
router.get('/', (req, res) => {
  try {
    const { status, page, limit } = req.query;
    const tasks = taskService.getAllTasks({ status, page, limit });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new task
router.post('/', (req, res) => {
  try {
    const task = taskService.createTask(req.body);
    res.status(201).json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// FIX: /stats route moved ABOVE /:id so "stats" is not matched as an id param
router.get('/stats', (req, res) => {
  try {
    const stats = taskService.getStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get task by ID
router.get('/:id', (req, res) => {
  try {
    const task = taskService.getTaskById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Full update of a task
router.put('/:id', (req, res) => {
  try {
    const task = taskService.updateTask(req.params.id, req.body);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete a task
router.delete('/:id', (req, res) => {
  try {
    const deleted = taskService.deleteTask(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark task as complete
router.patch('/:id/complete', (req, res) => {
  try {
    const task = taskService.completeTask(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Assign a task to a user
router.patch('/:id/assign', (req, res) => {
  try {
    const task = taskService.assignTask(req.params.id, req.body.assignee);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
