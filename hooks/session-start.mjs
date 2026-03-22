// Session Start Hook - Captures session start time and model
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import { join, dirname } from 'path';

// Import utilities
import { detectPlatform } from '../utils/platform-detector.mjs';
import { detectModel } from '../utils/model-detector.mjs';
import { getDefaultSessionFilePath, getDefaultLogFilePath } from '../utils/path-resolver.mjs';
import { logError, logWarning, logDebug } from '../utils/error-handler.mjs';
import { getSchemaVersion } from '../utils/schema-migration.mjs';

const MAX_MESSAGES = 1000;

function ensureDir(path) {
  try {
    const dir = dirname(path);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  } catch (err) {
    // Ignore directory creation errors
  }
}

try {
  logDebug('session-start', 'Starting session initialization');

  // Detect platform
  const platformResult = detectPlatform();
  const platform = platformResult.platform;
  logDebug('session-start', `Platform detected: ${platform}`, { method: platformResult.method, confidence: platformResult.confidence });

  // Detect model (SYNCHRONOUS)
  const model = detectModel(platform);
  logDebug('session-start', `Model detected: ${model}`);

  // Get file paths
  const stateFile = getDefaultSessionFilePath();
  const logFile = getDefaultLogFilePath();

  // Ensure directories exist
  ensureDir(stateFile);
  ensureDir(logFile);

  const sessionData = {
    schemaVersion: getSchemaVersion(),
    platform: platform,
    model: model,
    startTime: new Date().toISOString(),
    messages: [],
    errors: []
  };

  // Write initial session state
  writeFileSync(stateFile, JSON.stringify(sessionData, null, 2));

  logDebug('session-start', 'Session initialized successfully', { platform, model });

} catch (err) {
  // Log error but continue - fail-safe design
  logError('session-start', err, { stack: err.stack });

  // Try to write minimal state to prevent crashes
  try {
    const stateFile = getDefaultSessionFilePath();
    ensureDir(stateFile);
    writeFileSync(stateFile, JSON.stringify({
      schemaVersion: getSchemaVersion(),
      platform: 'unknown',
      model: 'unknown',
      startTime: new Date().toISOString(),
      messages: [],
      errors: [{ type: 'session-start', message: err.message, timestamp: new Date().toISOString() }]
    }, null, 2));
  } catch (writeErr) {
    // Critical failure - cannot write state
  }
}

// Always return continue: true
console.log(JSON.stringify({ continue: true }));
