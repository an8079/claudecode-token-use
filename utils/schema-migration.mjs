/**
 * Schema Migration Module
 * Schema versioning and migration utility
 */

const CURRENT_SCHEMA_VERSION = '1.1';

/**
 * Migrate session data from v1.0 to v1.1 schema.
 * @param {object} session - Raw session data (may lack schemaVersion)
 * @returns {object} Migrated session with schemaVersion, platform, and errors fields
 */
export function migrateSession(session) {
  // If schemaVersion exists and is "1.1" or higher, no migration needed
  if (session.schemaVersion && parseFloat(session.schemaVersion) >= 1.1) {
    return session;
  }

  // v1.0 -> v1.1: add missing fields with defaults
  return {
    ...session,
    schemaVersion: session.schemaVersion || '1.0',
    platform: session.platform || 'unknown',
    errors: session.errors || [],
    // Ensure messages is an array
    messages: session.messages || []
  };
}

/**
 * Migrate entire log file data.
 * @param {object} logData - Raw log data from token_usage.json
 * @returns {object} Migrated log data with schemaVersion
 */
export function migrateLog(logData) {
  // If schemaVersion exists and is "1.1" or higher, no migration needed
  if (logData.schemaVersion && parseFloat(logData.schemaVersion) >= 1.1) {
    return logData;
  }

  return {
    ...logData,
    schemaVersion: logData.schemaVersion || '1.0',
    sessions: (logData.sessions || []).map(migrateSession)
  };
}

/**
 * Check if data needs migration.
 * @param {object} data - Data to check
 * @returns {boolean} True if migration required
 */
export function needsMigration(data) {
  if (!data.schemaVersion) {
    return true;
  }
  return parseFloat(data.schemaVersion) < 1.1;
}

/**
 * Get the current schema version.
 * @returns {string} Current schema version
 */
export function getSchemaVersion() {
  return CURRENT_SCHEMA_VERSION;
}

/**
 * Validate migrated session data.
 * @param {object} session - Session data to validate
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateSession(session) {
  const errors = [];

  if (!session) {
    errors.push('Session is null or undefined');
    return { valid: false, errors };
  }

  if (!session.startTime) {
    errors.push('Missing required field: startTime');
  }

  // Validate messages array
  if (session.messages && !Array.isArray(session.messages)) {
    errors.push('Field "messages" must be an array');
  }

  // Validate message structure
  if (session.messages && Array.isArray(session.messages)) {
    session.messages.forEach((msg, idx) => {
      if (!msg.timestamp) {
        errors.push(`Message ${idx} missing timestamp`);
      }
      if (msg.inputTokens !== undefined && typeof msg.inputTokens !== 'number') {
        errors.push(`Message ${idx} has invalid inputTokens`);
      }
      if (msg.outputTokens !== undefined && typeof msg.outputTokens !== 'number') {
        errors.push(`Message ${idx} has invalid outputTokens`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

export default {
  migrateSession,
  migrateLog,
  needsMigration,
  getSchemaVersion,
  validateSession
};
