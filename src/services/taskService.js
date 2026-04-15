const crypto = require('crypto');
const { VALID_STATUSES, VALID_PRIORITIES } = require('../utils/validators');

// In-memory data store — resets on restart
const tasks = [];

function createTask({ title, description, priority, dueDate }) {
  if (!title || typeof title !== 'string' || title.trim() === '') {
    throw new Error('Title is required');
  }

  const task = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: description || '',
    status: 'pending',
    priority: VALID_PRIORITIES.includes(priority) ? priority : 'medium',
    dueDate: dueDate || null,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };

  tasks.push(task);
  return task;
}

function getAllTasks({ status, page, limit } = {}) {
  let filtered = [...tasks];

  // Filter by status
  if (status) {
    filtered = filtered.filter((t) => t.status === status);
  }

  // Pagination
  if (page && limit) {
    const p = parseInt(page);
    const l = parseInt(limit);
    const start = (p - 1) * l;
    const end = start + l;
    filtered = filtered.slice(start, end);
  }

  return filtered;
}

function getTaskById(id) {
  return tasks.find((t) => t.id === id) || null;
}

function updateTask(id, updates) {
  const task = getTaskById(id);
  if (!task) return null;

  if (updates.title !== undefined) {
    if (typeof updates.title !== 'string' || updates.title.trim() === '') {
      throw new Error('Title cannot be empty');
    }
    task.title = updates.title.trim();
  }

  if (updates.description !== undefined) {
    task.description = updates.description;
  }

  if (updates.status !== undefined) {
    if (!VALID_STATUSES.includes(updates.status)) {
      throw new Error(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
    }
    task.status = updates.status;
  }

  if (updates.priority !== undefined) {
    if (!VALID_PRIORITIES.includes(updates.priority)) {
      throw new Error(`Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}`);
    }
    task.priority = updates.priority;
  }

  if (updates.dueDate !== undefined) {
    task.dueDate = updates.dueDate;
  }

  return task;
}

function deleteTask(id) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;
  tasks.splice(index, 1);
  return true;
}

function completeTask(id) {
  const task = getTaskById(id);
  if (!task) return null;

  task.status = 'completed';
  task.completedAt = new Date().toISOString();
  return task;
}

function getStats() {
  const stats = {
    total: tasks.length,
    pending: 0,
    'in-progress': 0,
    completed: 0,
    overdue: 0,
  };

  const now = new Date();

  tasks.forEach((task) => {
    stats[task.status]++;

    if (task.dueDate && new Date(task.dueDate) < now && task.status !== 'completed') {
      stats.overdue++;
    }
  });

  return stats;
}

// Expose tasks array for testing (to reset between tests)
function _resetTasks() {
  tasks.length = 0;
}

function assignTask(id, assignee) {
  const task = getTaskById(id);
  if (!task) return null;

  if (assignee === undefined || assignee === null || typeof assignee !== 'string') {
    throw new Error('Assignee must be a string');
  }

  if (assignee.trim() === '') {
    throw new Error('Assignee cannot be empty');
  }

  task.assignee = assignee.trim();
  return task;
}

module.exports = {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
  completeTask,
  assignTask,
  getStats,
  _resetTasks,
};
