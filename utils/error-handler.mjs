/**
 * Error Handler Module
 * Centralized error handling with logging
 */

const DEBUG = process.env.DEBUG === 'true' || process.env.DEBUG === '1';

/**
 * Log an error to stderr with context.
 * @param {string} context - Where the error occurred (e.g., "session-start", "track-usage")
 * @param {Error|string} error - The error object or message
 * @param {object} [additionalData] - Optional metadata to log
 */
export function logError(context, error, additionalData = {}) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errorStack = error instanceof Error ? error.stack : '';

  const logObject = {
    level: 'ERROR',
    timestamp: new Date().toISOString(),
    context,
    message: errorMessage,
    ...additionalData
  };

  if (errorStack) {
    logObject.stack = errorStack;
  }

  // Write to stderr
  console.error(`[TOKEN-TRACKER ERROR] ${JSON.stringify(logObject)}`);
}

/**
 * Log a warning to stderr.
 * @param {string} context - Where the warning occurred
 * @param {string} message - Warning message
 * @param {object} [additionalData] - Optional metadata
 */
export function logWarning(context, message, additionalData = {}) {
  const logObject = {
    level: 'WARN',
    timestamp: new Date().toISOString(),
    context,
    message,
    ...additionalData
  };

  console.error(`[TOKEN-TRACKER WARN] ${JSON.stringify(logObject)}`);
}

/**
 * Log debug information (only if DEBUG env var is set).
 * @param {string} context - Debug location
 * @param {string} message - Debug message
 * @param {object} [additionalData] - Optional metadata
 */
export function logDebug(context, message, additionalData = {}) {
  if (!DEBUG) return;

  const logObject = {
    level: 'DEBUG',
    timestamp: new Date().toISOString(),
    context,
    message,
    ...additionalData
  };

  console.error(`[TOKEN-TRACKER DEBUG] ${JSON.stringify(logObject)}`);
}

export default { logError, logWarning, logDebug };
