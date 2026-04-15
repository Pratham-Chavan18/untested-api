# Bug Report — Task Manager API

## Bug 1: `GET /tasks/stats` returns 404 instead of stats ✅ FIXED

### Expected Behavior
`GET /tasks/stats` should return a JSON object with task counts:
```json
{ "total": 0, "pending": 0, "in-progress": 0, "completed": 0, "overdue": 0 }
```

### Actual Behavior
Returns `404 { "error": "Task not found" }`.

### How I Discovered It
Integration tests for `GET /tasks/stats` — all three stats tests returned 404 instead of 200. The string `"stats"` was being captured by the `/:id` route parameter.

### Where in the Code
**File:** `src/routes/tasks.js`  
**Root cause:** The `router.get('/:id', ...)` route (line 28) is defined **before** `router.get('/stats', ...)` (line 81). Express matches routes top-to-bottom, so `GET /tasks/stats` hits `/:id` first with `id = "stats"`, which doesn't match any task → 404.

### Fix
Moved the `/stats` route definition **above** the `/:id` route. Static routes must always come before parameterized routes in Express.

---

## Bug 2: Pagination returns `limit + 1` items (off-by-one) ✅ FIXED

### Expected Behavior
`GET /tasks?page=1&limit=2` should return **2** tasks.

### Actual Behavior
Returns **3** tasks. Every paginated request returns one extra item beyond the requested limit.

### How I Discovered It
Both unit tests (`taskService.getAllTasks` pagination) and integration tests (`GET /tasks?page=1&limit=2`) failed — expected length 2, received length 3.

### Where in the Code
**File:** `src/services/taskService.js`, `getAllTasks()` function  
**Root cause (line 41):**
```js
const end = start + l + 1;  // ← the + 1 is wrong
```
`Array.prototype.slice(start, end)` already uses an **exclusive** upper bound, so the extra `+ 1` causes an off-by-one error.

### Fix
Changed to `const end = start + l;` — no `+ 1` needed since `slice()` is already end-exclusive.

---

## Bug 3: `completeTask` does not set `completedAt` ✅ FIXED

### Expected Behavior
When a task is marked as complete via `PATCH /tasks/:id/complete`, the `completedAt` field should be set to the current ISO timestamp.

### Actual Behavior
`completedAt` remains `null` after completing a task. Only `status` is updated to `"completed"`.

### How I Discovered It
Both the unit test (`taskService.completeTask — sets completedAt timestamp`) and integration test (`PATCH /tasks/:id/complete — sets completedAt timestamp`) failed — `completedAt` was `null` when it should have been an ISO date string.

### Where in the Code
**File:** `src/services/taskService.js`, `completeTask()` function (line 99)  
**Root cause:** The function sets `task.status = 'completed'` but never assigns `task.completedAt`.

### Fix
Added `task.completedAt = new Date().toISOString();` right after setting the status.

---

## Design Decisions — `PATCH /tasks/:id/assign`

### Validation
- **Non-empty string required:** An empty string or whitespace-only string is rejected (400). An assignee name should be meaningful.
- **Type checking:** Non-string values (numbers, null, undefined) are rejected with a clear error message.
- **Whitespace trimming:** Names like `"  Alice  "` are trimmed to `"Alice"` for consistency.

### Reassignment
- Reassignment is **allowed without restriction**. If a task is already assigned to Alice and you send `{ "assignee": "Bob" }`, it simply updates to Bob. I chose not to block reassignment because in real workflows, tasks frequently change hands. If blocking were needed, the client can check the current assignee before reassigning.

### No unassign endpoint
- I didn't add an explicit unassign — it wasn't in scope. If needed, a `DELETE /tasks/:id/assign` or sending `{ "assignee": null }` could be added later.
