// Input validation helpers
const VALID_STATUSES = ['pending', 'in-progress', 'completed'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

function validateTitle(title) {
  if (!title || typeof title !== 'string' || title.trim() === '') {
    return 'Title is required and must be a non-empty string';
  }
  return null;
}

function validateStatus(status) {
  if (status && !VALID_STATUSES.includes(status)) {
    return `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`;
  }
  return null;
}

function validatePriority(priority) {
  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return `Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}`;
  }
  return null;
}

module.exports = {
  VALID_STATUSES,
  VALID_PRIORITIES,
  validateTitle,
  validateStatus,
  validatePriority,
};
