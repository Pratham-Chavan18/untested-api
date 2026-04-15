const {
  VALID_STATUSES,
  VALID_PRIORITIES,
  validateTitle,
  validateStatus,
  validatePriority,
} = require('../src/utils/validators');

describe('validators', () => {
  describe('constants', () => {
    test('VALID_STATUSES contains correct values', () => {
      expect(VALID_STATUSES).toEqual(['pending', 'in-progress', 'completed']);
    });

    test('VALID_PRIORITIES contains correct values', () => {
      expect(VALID_PRIORITIES).toEqual(['low', 'medium', 'high']);
    });
  });

  describe('validateTitle', () => {
    test('returns null for valid title', () => {
      expect(validateTitle('My Task')).toBeNull();
    });

    test('returns error for empty string', () => {
      expect(validateTitle('')).toBe('Title is required and must be a non-empty string');
    });

    test('returns error for null', () => {
      expect(validateTitle(null)).toBe('Title is required and must be a non-empty string');
    });

    test('returns error for undefined', () => {
      expect(validateTitle(undefined)).toBe('Title is required and must be a non-empty string');
    });

    test('returns error for whitespace-only string', () => {
      expect(validateTitle('   ')).toBe('Title is required and must be a non-empty string');
    });
  });

  describe('validateStatus', () => {
    test('returns null for valid status', () => {
      expect(validateStatus('pending')).toBeNull();
      expect(validateStatus('in-progress')).toBeNull();
      expect(validateStatus('completed')).toBeNull();
    });

    test('returns null when no status provided', () => {
      expect(validateStatus(undefined)).toBeNull();
      expect(validateStatus(null)).toBeNull();
    });

    test('returns error for invalid status', () => {
      expect(validateStatus('invalid')).toContain('Invalid status');
    });
  });

  describe('validatePriority', () => {
    test('returns null for valid priority', () => {
      expect(validatePriority('low')).toBeNull();
      expect(validatePriority('medium')).toBeNull();
      expect(validatePriority('high')).toBeNull();
    });

    test('returns null when no priority provided', () => {
      expect(validatePriority(undefined)).toBeNull();
      expect(validatePriority(null)).toBeNull();
    });

    test('returns error for invalid priority', () => {
      expect(validatePriority('urgent')).toContain('Invalid priority');
    });
  });
});
