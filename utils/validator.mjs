/**
 * Validator Module
 * Event validation schema
 */

/**
 * Validate hook event arguments against expected schema.
 * @param {string} hookName - Name of the hook (e.g., "UserPromptSubmit")
 * @param {object} args - Arguments passed to the hook
 * @returns {{ valid: boolean, errors: string[] }}
 *   - valid: true if args match expected schema
 *   - errors: Array of validation error messages
 */
export function validateHookArgs(hookName, args) {
  switch (hookName) {
    case 'SessionStart':
      return validateSessionStart(args);
    case 'UserPromptSubmit':
      return validateUserPromptSubmit(args);
    case 'SessionEnd':
      return validateSessionEnd(args);
    default:
      return { valid: true, errors: [] };
  }
}

/**
 * Validate session start event (no args expected).
 * @param {object} args - Arguments (should be empty)
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSessionStart(args) {
  const errors = [];

  // SessionStart should have no arguments or empty object
  if (args === null || args === undefined) {
    return { valid: true, errors: [] };
  }

  if (typeof args !== 'object') {
    errors.push('SessionStart args must be an object or null');
  }

  // If args is an object, it should be empty or have only optional fields
  if (typeof args === 'object' && args !== null) {
    const allowedFields = [];
    const receivedFields = Object.keys(args);

    for (const field of receivedFields) {
      if (!allowedFields.includes(field)) {
        errors.push(`Unexpected field in SessionStart: ${field}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate user prompt submit event.
 * @param {object} args - Event payload
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateUserPromptSubmit(args) {
  const errors = [];

  // args should be an object
  if (args === null || args === undefined) {
    // args may be null/undefined for UserPromptSubmit - this is valid
    return { valid: true, errors: [] };
  }

  if (typeof args !== 'object') {
    errors.push('UserPromptSubmit args must be an object');
    return { valid: false, errors };
  }

  // Validate optional fields if present
  if (args.prompt !== undefined && typeof args.prompt !== 'string') {
    errors.push('Field "prompt" must be a string');
  }

  if (args.timestamp !== undefined) {
    const timestamp = new Date(args.timestamp);
    if (isNaN(timestamp.getTime())) {
      errors.push('Field "timestamp" must be a valid ISO date string');
    }
  }

  // Allow any other fields - be permissive
  return { valid: errors.length === 0, errors };
}

/**
 * Validate session end event (no args expected).
 * @param {object} args - Arguments (should be empty)
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSessionEnd(args) {
  const errors = [];

  // SessionEnd should have no arguments or empty object
  if (args === null || args === undefined) {
    return { valid: true, errors: [] };
  }

  if (typeof args !== 'object') {
    errors.push('SessionEnd args must be an object or null');
  }

  // If args is an object, it should be empty or have only optional fields
  if (typeof args === 'object' && args !== null) {
    const allowedFields = [];
    const receivedFields = Object.keys(args);

    for (const field of receivedFields) {
      if (!allowedFields.includes(field)) {
        errors.push(`Unexpected field in SessionEnd: ${field}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export default { validateHookArgs, validateSessionStart, validateUserPromptSubmit, validateSessionEnd };
