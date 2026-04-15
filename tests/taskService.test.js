const taskService = require('../src/services/taskService');

// Reset the in-memory store before each test
beforeEach(() => {
  taskService._resetTasks();
});

// ─── createTask ───────────────────────────────────────────────────────────────

describe('taskService.createTask', () => {
  test('creates a task with valid input', () => {
    const task = taskService.createTask({
      title: 'Write tests',
      description: 'Cover all endpoints',
      priority: 'high',
    });

    expect(task).toMatchObject({
      title: 'Write tests',
      description: 'Cover all endpoints',
      status: 'pending',
      priority: 'high',
      completedAt: null,
    });
    expect(task.id).toBeDefined();
    expect(task.createdAt).toBeDefined();
  });

  test('trims whitespace from title', () => {
    const task = taskService.createTask({ title: '  Trimmed  ' });
    expect(task.title).toBe('Trimmed');
  });

  test('defaults priority to medium if invalid value provided', () => {
    const task = taskService.createTask({ title: 'Test', priority: 'urgent' });
    expect(task.priority).toBe('medium');
  });

  test('defaults description to empty string if not provided', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(task.description).toBe('');
  });

  test('defaults dueDate to null if not provided', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(task.dueDate).toBeNull();
  });

  test('stores dueDate when provided', () => {
    const due = '2026-12-31T00:00:00.000Z';
    const task = taskService.createTask({ title: 'Test', dueDate: due });
    expect(task.dueDate).toBe(due);
  });

  test('throws when title is missing', () => {
    expect(() => taskService.createTask({})).toThrow('Title is required');
  });

  test('throws when title is empty string', () => {
    expect(() => taskService.createTask({ title: '' })).toThrow('Title is required');
  });

  test('throws when title is only whitespace', () => {
    expect(() => taskService.createTask({ title: '   ' })).toThrow('Title is required');
  });

  test('throws when title is not a string', () => {
    expect(() => taskService.createTask({ title: 123 })).toThrow('Title is required');
  });
});

// ─── getAllTasks ───────────────────────────────────────────────────────────────

describe('taskService.getAllTasks', () => {
  test('returns empty array when no tasks exist', () => {
    expect(taskService.getAllTasks()).toEqual([]);
  });

  test('returns all tasks', () => {
    taskService.createTask({ title: 'Task 1' });
    taskService.createTask({ title: 'Task 2' });
    expect(taskService.getAllTasks()).toHaveLength(2);
  });

  test('filters tasks by status', () => {
    taskService.createTask({ title: 'Task 1' }); // status: pending
    const task2 = taskService.createTask({ title: 'Task 2' });
    taskService.updateTask(task2.id, { status: 'in-progress' });

    const pendingTasks = taskService.getAllTasks({ status: 'pending' });
    expect(pendingTasks).toHaveLength(1);
    expect(pendingTasks[0].title).toBe('Task 1');
  });

  test('returns empty array for status with no matching tasks', () => {
    taskService.createTask({ title: 'Task 1' }); // status: pending
    const result = taskService.getAllTasks({ status: 'completed' });
    expect(result).toEqual([]);
  });

  // BUG: pagination has off-by-one error — returns limit+1 items
  test('paginates results correctly', () => {
    for (let i = 1; i <= 5; i++) {
      taskService.createTask({ title: `Task ${i}` });
    }

    const page1 = taskService.getAllTasks({ page: '1', limit: '2' });
    expect(page1).toHaveLength(2);
  });

  test('paginates — page 2 returns correct items', () => {
    for (let i = 1; i <= 5; i++) {
      taskService.createTask({ title: `Task ${i}` });
    }

    const page2 = taskService.getAllTasks({ page: '2', limit: '2' });
    expect(page2).toHaveLength(2);
    expect(page2[0].title).toBe('Task 3');
    expect(page2[1].title).toBe('Task 4');
  });

  test('returns remaining items on last page', () => {
    for (let i = 1; i <= 5; i++) {
      taskService.createTask({ title: `Task ${i}` });
    }

    const page3 = taskService.getAllTasks({ page: '3', limit: '2' });
    expect(page3).toHaveLength(1);
    expect(page3[0].title).toBe('Task 5');
  });
});

// ─── getTaskById ──────────────────────────────────────────────────────────────

describe('taskService.getTaskById', () => {
  test('returns a task by id', () => {
    const created = taskService.createTask({ title: 'Find me' });
    const task = taskService.getTaskById(created.id);
    expect(task.title).toBe('Find me');
  });

  test('returns null for non-existent id', () => {
    const task = taskService.getTaskById('non-existent-id');
    expect(task).toBeNull();
  });
});

// ─── updateTask ───────────────────────────────────────────────────────────────

describe('taskService.updateTask', () => {
  test('updates title', () => {
    const task = taskService.createTask({ title: 'Original' });
    const updated = taskService.updateTask(task.id, { title: 'Updated' });
    expect(updated.title).toBe('Updated');
  });

  test('updates description', () => {
    const task = taskService.createTask({ title: 'Test' });
    const updated = taskService.updateTask(task.id, { description: 'New desc' });
    expect(updated.description).toBe('New desc');
  });

  test('updates status to valid value', () => {
    const task = taskService.createTask({ title: 'Test' });
    const updated = taskService.updateTask(task.id, { status: 'in-progress' });
    expect(updated.status).toBe('in-progress');
  });

  test('updates priority to valid value', () => {
    const task = taskService.createTask({ title: 'Test' });
    const updated = taskService.updateTask(task.id, { priority: 'high' });
    expect(updated.priority).toBe('high');
  });

  test('updates dueDate', () => {
    const task = taskService.createTask({ title: 'Test' });
    const due = '2026-12-31T00:00:00.000Z';
    const updated = taskService.updateTask(task.id, { dueDate: due });
    expect(updated.dueDate).toBe(due);
  });

  test('returns null for non-existent id', () => {
    const result = taskService.updateTask('fake-id', { title: 'Nope' });
    expect(result).toBeNull();
  });

  test('throws when setting title to empty string', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.updateTask(task.id, { title: '' })).toThrow('Title cannot be empty');
  });

  test('throws when setting invalid status', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.updateTask(task.id, { status: 'invalid' })).toThrow('Invalid status');
  });

  test('throws when setting invalid priority', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.updateTask(task.id, { priority: 'urgent' })).toThrow('Invalid priority');
  });
});

// ─── deleteTask ───────────────────────────────────────────────────────────────

describe('taskService.deleteTask', () => {
  test('deletes an existing task', () => {
    const task = taskService.createTask({ title: 'Delete me' });
    const result = taskService.deleteTask(task.id);
    expect(result).toBe(true);
    expect(taskService.getAllTasks()).toHaveLength(0);
  });

  test('returns false for non-existent id', () => {
    const result = taskService.deleteTask('fake-id');
    expect(result).toBe(false);
  });
});

// ─── completeTask ─────────────────────────────────────────────────────────────

describe('taskService.completeTask', () => {
  test('marks a task as completed', () => {
    const task = taskService.createTask({ title: 'Finish this' });
    const completed = taskService.completeTask(task.id);
    expect(completed.status).toBe('completed');
  });

  // BUG: completeTask does NOT set completedAt
  test('sets completedAt timestamp', () => {
    const task = taskService.createTask({ title: 'Finish this' });
    const completed = taskService.completeTask(task.id);
    expect(completed.completedAt).not.toBeNull();
    expect(typeof completed.completedAt).toBe('string');
  });

  test('returns null for non-existent id', () => {
    const result = taskService.completeTask('fake-id');
    expect(result).toBeNull();
  });
});

// ─── getStats ─────────────────────────────────────────────────────────────────

describe('taskService.getStats', () => {
  test('returns zeroes when no tasks exist', () => {
    const stats = taskService.getStats();
    expect(stats).toEqual({
      total: 0,
      pending: 0,
      'in-progress': 0,
      completed: 0,
      overdue: 0,
    });
  });

  test('counts tasks by status', () => {
    taskService.createTask({ title: 'Task 1' }); // pending
    const t2 = taskService.createTask({ title: 'Task 2' });
    taskService.updateTask(t2.id, { status: 'in-progress' });
    const t3 = taskService.createTask({ title: 'Task 3' });
    taskService.completeTask(t3.id); // completed

    const stats = taskService.getStats();
    expect(stats.total).toBe(3);
    expect(stats.pending).toBe(1);
    expect(stats['in-progress']).toBe(1);
    expect(stats.completed).toBe(1);
  });

  test('counts overdue tasks (past dueDate & not completed)', () => {
    taskService.createTask({
      title: 'Overdue task',
      dueDate: '2020-01-01T00:00:00.000Z',
    });
    taskService.createTask({
      title: 'Future task',
      dueDate: '2099-01-01T00:00:00.000Z',
    });

    const stats = taskService.getStats();
    expect(stats.overdue).toBe(1);
  });

  test('does not count completed tasks as overdue', () => {
    const task = taskService.createTask({
      title: 'Done overdue',
      dueDate: '2020-01-01T00:00:00.000Z',
    });
    taskService.completeTask(task.id);

    const stats = taskService.getStats();
    expect(stats.overdue).toBe(0);
  });
});

// ─── assignTask ───────────────────────────────────────────────────────────────

describe('taskService.assignTask', () => {
  test('assigns a user to a task', () => {
    const task = taskService.createTask({ title: 'Assign me' });
    const assigned = taskService.assignTask(task.id, 'Alice');
    expect(assigned.assignee).toBe('Alice');
  });

  test('trims whitespace from assignee name', () => {
    const task = taskService.createTask({ title: 'Test' });
    const assigned = taskService.assignTask(task.id, '  Bob  ');
    expect(assigned.assignee).toBe('Bob');
  });

  test('allows reassignment to a different user', () => {
    const task = taskService.createTask({ title: 'Test' });
    taskService.assignTask(task.id, 'Alice');
    const reassigned = taskService.assignTask(task.id, 'Bob');
    expect(reassigned.assignee).toBe('Bob');
  });

  test('returns null for non-existent task', () => {
    const result = taskService.assignTask('fake-id', 'Alice');
    expect(result).toBeNull();
  });

  test('throws when assignee is empty string', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.assignTask(task.id, '')).toThrow('Assignee cannot be empty');
  });

  test('throws when assignee is only whitespace', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.assignTask(task.id, '   ')).toThrow('Assignee cannot be empty');
  });

  test('throws when assignee is not a string', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.assignTask(task.id, 123)).toThrow('Assignee must be a string');
  });

  test('throws when assignee is null', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.assignTask(task.id, null)).toThrow('Assignee must be a string');
  });

  test('throws when assignee is undefined (not provided)', () => {
    const task = taskService.createTask({ title: 'Test' });
    expect(() => taskService.assignTask(task.id, undefined)).toThrow('Assignee must be a string');
  });
});

