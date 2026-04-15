const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

// Reset the in-memory store before each test
beforeEach(() => {
  taskService._resetTasks();
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function createSampleTask(overrides = {}) {
  return request(app)
    .post('/tasks')
    .send({
      title: 'Sample Task',
      description: 'A sample task for testing',
      priority: 'medium',
      ...overrides,
    });
}

// ─── Health Check ─────────────────────────────────────────────────────────────

describe('GET /health', () => {
  test('returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ─── POST /tasks ──────────────────────────────────────────────────────────────

describe('POST /tasks', () => {
  test('creates a task with valid data', async () => {
    const res = await createSampleTask();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'Sample Task',
      description: 'A sample task for testing',
      status: 'pending',
      priority: 'medium',
    });
    expect(res.body.id).toBeDefined();
    expect(res.body.createdAt).toBeDefined();
  });

  test('creates a task with only title', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Minimal' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Minimal');
    expect(res.body.description).toBe('');
    expect(res.body.priority).toBe('medium');
  });

  test('returns 400 when title is missing', async () => {
    const res = await request(app).post('/tasks').send({ description: 'No title' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when title is empty string', async () => {
    const res = await request(app).post('/tasks').send({ title: '' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when body is empty', async () => {
    const res = await request(app).post('/tasks').send({});
    expect(res.status).toBe(400);
  });
});

// ─── GET /tasks ───────────────────────────────────────────────────────────────

describe('GET /tasks', () => {
  test('returns empty array when no tasks', async () => {
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns all tasks', async () => {
    await createSampleTask({ title: 'Task 1' });
    await createSampleTask({ title: 'Task 2' });
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  test('filters by status', async () => {
    await createSampleTask({ title: 'Pending task' });
    const created = await createSampleTask({ title: 'In progress task' });
    await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ status: 'in-progress' });

    const res = await request(app).get('/tasks?status=pending');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('Pending task');
  });

  test('returns empty array for status with no matches', async () => {
    await createSampleTask();
    const res = await request(app).get('/tasks?status=completed');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  // BUG: pagination off-by-one — returns limit+1 items
  test('paginates results', async () => {
    for (let i = 1; i <= 5; i++) {
      await createSampleTask({ title: `Task ${i}` });
    }

    const res = await request(app).get('/tasks?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  test('paginates — page 2', async () => {
    for (let i = 1; i <= 5; i++) {
      await createSampleTask({ title: `Task ${i}` });
    }

    const res = await request(app).get('/tasks?page=2&limit=2');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].title).toBe('Task 3');
  });
});

// ─── GET /tasks/:id ───────────────────────────────────────────────────────────

describe('GET /tasks/:id', () => {
  test('returns a task by id', async () => {
    const created = await createSampleTask();
    const res = await request(app).get(`/tasks/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Sample Task');
  });

  test('returns 404 for non-existent task', async () => {
    const res = await request(app).get('/tasks/non-existent-id');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Task not found');
  });
});

// ─── PUT /tasks/:id ──────────────────────────────────────────────────────────

describe('PUT /tasks/:id', () => {
  test('updates a task', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ title: 'Updated Title', priority: 'high' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated Title');
    expect(res.body.priority).toBe('high');
  });

  test('returns 404 for non-existent task', async () => {
    const res = await request(app)
      .put('/tasks/fake-id')
      .send({ title: 'Nope' });
    expect(res.status).toBe(404);
  });

  test('returns 400 for invalid status', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ status: 'invalid_status' });
    expect(res.status).toBe(400);
  });

  test('returns 400 for empty title', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ title: '' });
    expect(res.status).toBe(400);
  });

  test('returns 400 for invalid priority', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ priority: 'critical' });
    expect(res.status).toBe(400);
  });
});

// ─── DELETE /tasks/:id ────────────────────────────────────────────────────────

describe('DELETE /tasks/:id', () => {
  test('deletes a task', async () => {
    const created = await createSampleTask();
    const res = await request(app).delete(`/tasks/${created.body.id}`);
    expect(res.status).toBe(204);

    // Verify it's gone
    const check = await request(app).get(`/tasks/${created.body.id}`);
    expect(check.status).toBe(404);
  });

  test('returns 404 for non-existent task', async () => {
    const res = await request(app).delete('/tasks/fake-id');
    expect(res.status).toBe(404);
  });
});

// ─── PATCH /tasks/:id/complete ────────────────────────────────────────────────

describe('PATCH /tasks/:id/complete', () => {
  test('marks a task as completed', async () => {
    const created = await createSampleTask();
    const res = await request(app).patch(`/tasks/${created.body.id}/complete`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
  });

  // BUG: completedAt is NOT set by completeTask
  test('sets completedAt timestamp', async () => {
    const created = await createSampleTask();
    const res = await request(app).patch(`/tasks/${created.body.id}/complete`);
    expect(res.status).toBe(200);
    expect(res.body.completedAt).not.toBeNull();
  });

  test('returns 404 for non-existent task', async () => {
    const res = await request(app).patch('/tasks/fake-id/complete');
    expect(res.status).toBe(404);
  });
});

// ─── GET /tasks/stats ─────────────────────────────────────────────────────────

describe('GET /tasks/stats', () => {
  // BUG: /tasks/stats is matched by /:id where id="stats" — returns 404
  test('returns stats with zero counts when empty', async () => {
    const res = await request(app).get('/tasks/stats');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      total: 0,
      pending: 0,
      'in-progress': 0,
      completed: 0,
      overdue: 0,
    });
  });

  test('returns correct counts after creating tasks', async () => {
    await createSampleTask({ title: 'Pending 1' });
    await createSampleTask({ title: 'Pending 2' });
    const created = await createSampleTask({ title: 'In progress' });
    await request(app)
      .put(`/tasks/${created.body.id}`)
      .send({ status: 'in-progress' });

    const res = await request(app).get('/tasks/stats');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.pending).toBe(2);
    expect(res.body['in-progress']).toBe(1);
  });

  test('counts overdue tasks', async () => {
    await createSampleTask({
      title: 'Overdue',
      dueDate: '2020-01-01T00:00:00.000Z',
    });
    await createSampleTask({
      title: 'Not overdue',
      dueDate: '2099-01-01T00:00:00.000Z',
    });

    const res = await request(app).get('/tasks/stats');
    expect(res.status).toBe(200);
    expect(res.body.overdue).toBe(1);
  });
});

// ─── PATCH /tasks/:id/assign ──────────────────────────────────────────────────

describe('PATCH /tasks/:id/assign', () => {
  test('assigns a user to a task', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 'Alice' });

    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Alice');
  });

  test('returns the full updated task object', async () => {
    const created = await createSampleTask({ title: 'My Task' });
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 'Bob' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('My Task');
    expect(res.body.assignee).toBe('Bob');
    expect(res.body.id).toBe(created.body.id);
  });

  test('allows reassignment', async () => {
    const created = await createSampleTask();
    await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 'Alice' });

    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 'Bob' });

    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Bob');
  });

  test('trims whitespace from assignee', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: '  Alice  ' });

    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Alice');
  });

  test('returns 404 for non-existent task', async () => {
    const res = await request(app)
      .patch('/tasks/fake-id/assign')
      .send({ assignee: 'Alice' });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Task not found');
  });

  test('returns 400 when assignee is missing', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({});
    expect(res.status).toBe(400);
  });

  test('returns 400 when assignee is empty string', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: '' });
    expect(res.status).toBe(400);
  });

  test('returns 400 when assignee is not a string', async () => {
    const created = await createSampleTask();
    const res = await request(app)
      .patch(`/tasks/${created.body.id}/assign`)
      .send({ assignee: 123 });
    expect(res.status).toBe(400);
  });
});

