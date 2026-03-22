// Session End Hook - Saves accumulated usage to JSON file with atomic writes and locking
import { readFileSync, writeFileSync, existsSync, unlinkSync, renameSync, mkdirSync } from 'fs';
import { homedir } from 'os';
import { join, dirname } from 'path';

// Import utilities
import { getDefaultSessionFilePath, getDefaultLogFilePath } from '../utils/path-resolver.mjs';
import { migrateSession, migrateLog, needsMigration, getSchemaVersion } from '../utils/schema-migration.mjs';
import { logError, logWarning, logDebug } from '../utils/error-handler.mjs';
import { acquireLock, releaseLock, atomicWriteSync } from '../utils/fs-lock.mjs';

// Constants
const MAX_BACKUPS = 5;
const LOCK_EXTENSION = '.lock';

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

function loadState() {
  const stateFile = getDefaultSessionFilePath();
  try {
    if (existsSync(stateFile)) {
      const data = readFileSync(stateFile, 'utf-8');
      const parsed = JSON.parse(data);
      return migrateSession(parsed);
    }
  } catch (err) {
    logWarning('session-end', 'Failed to load state', { error: err.message });
  }
  return null;
}

function createBackup(logFile) {
  if (!existsSync(logFile)) return;

  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = logFile + '.backup.' + timestamp;

    // Read current log
    const content = readFileSync(logFile, 'utf-8');

    // Create backup directory if needed
    const backupDir = join(dirname(logFile), 'backups');
    if (!existsSync(backupDir)) {
      mkdirSync(backupDir, { recursive: true });
    }

    // Write backup with timestamp
    const backupFile = join(backupDir, 'token_usage.' + timestamp + '.json');
    writeFileSync(backupFile, content, 'utf-8');

    // Clean up old backups (keep only MAX_BACKUPS)
    cleanupOldBackups(backupDir);

    logDebug('session-end', 'Backup created', { backupFile });
  } catch (err) {
    logWarning('session-end', 'Failed to create backup', { error: err.message });
  }
}

function cleanupOldBackups(backupDir) {
  try {
    const fs = require('fs');
    const files = fs.readdirSync(backupDir)
      .filter(f => f.startsWith('token_usage.') && f.endsWith('.json'))
      .map(f => ({
        name: f,
        path: join(backupDir, f),
        mtime: fs.statSync(join(backupDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.mtime - a.mtime);

    // Remove old backups beyond MAX_BACKUPS
    if (files.length > MAX_BACKUPS) {
      for (let i = MAX_BACKUPS; i < files.length; i++) {
        try {
          unlinkSync(files[i].path);
          logDebug('session-end', 'Removed old backup', { file: files[i].name });
        } catch {}
      }
    }
  } catch (err) {
    // Ignore cleanup errors
  }
}

function appendToLogWithLock(sessionData) {
  const logFile = getDefaultLogFilePath();
  const lockFile = logFile + LOCK_EXTENSION;

  ensureDir(logFile);

  // Acquire lock
  let lockAcquired = false;
  try {
    // Simple lock implementation for sync context
    const maxWait = 5000;
    const startTime = Date.now();

    while (!lockAcquired && (Date.now() - startTime < maxWait)) {
      try {
        if (!existsSync(lockFile)) {
          writeFileSync(lockFile, JSON.stringify({ pid: process.pid, timestamp: Date.now() }), { flag: 'wx' });
          lockAcquired = true;
        }
      } catch {
        // Lock exists, check if stale
        try {
          const lockData = JSON.parse(readFileSync(lockFile, 'utf-8'));
          if (Date.now() - lockData.timestamp > 30000) {
            // Lock is stale, remove it
            try {
              unlinkSync(lockFile);
            } catch {}
            continue;
          }
        } catch {}
        // Wait and retry
        const waitTime = Date.now();
        while (Date.now() - waitTime < 100) {}
      }
    }

    if (!lockAcquired) {
      logWarning('session-end', 'Failed to acquire lock, writing without lock');
    }

    // Load existing log with migration
    let log = { sessions: [] };
    try {
      if (existsSync(logFile)) {
        const rawData = readFileSync(logFile, 'utf-8');
        const parsed = JSON.parse(rawData);
        log = migrateLog(parsed);
      }
    } catch (err) {
      logWarning('session-end', 'Failed to load log, starting fresh', { error: err.message });
    }

    // Validate session has messages
    if (!sessionData.messages || sessionData.messages.length === 0) {
      logDebug('session-end', 'No messages to save');
      return;
    }

    // Find existing session for today with same model
    const today = new Date().toISOString().split('T')[0];
    const existingIdx = log.sessions.findIndex(s =>
      s.startTime && s.startTime.startsWith(today) && s.model === sessionData.model
    );

    if (existingIdx >= 0) {
      // Merge messages into existing session
      log.sessions[existingIdx].messages = [
        ...(log.sessions[existingIdx].messages || []),
        ...sessionData.messages
      ];
      log.sessions[existingIdx].endTime = sessionData.endTime;
    } else {
      // Add new session
      log.sessions.unshift({
        ...sessionData,
        schemaVersion: getSchemaVersion()
      });
    }

    // Atomic write
    const content = JSON.stringify(log, null, 2);
    const tempPath = logFile + '.tmp.' + Date.now();
    writeFileSync(tempPath, content, 'utf-8');
    renameSync(tempPath, logFile);

    logDebug('session-end', 'Log updated', { sessionCount: log.sessions.length });

  } catch (err) {
    logError('session-end', err, { operation: 'appendToLog' });
  } finally {
    // Release lock
    if (lockAcquired) {
      try {
        if (existsSync(lockFile)) {
          unlinkSync(lockFile);
        }
      } catch {}
    }
  }
}

function resetState() {
  const stateFile = getDefaultSessionFilePath();
  try {
    const currentState = loadState();
    const newState = {
      schemaVersion: getSchemaVersion(),
      platform: currentState?.platform || 'unknown',
      model: currentState?.model || 'unknown',
      startTime: new Date().toISOString(),
      messages: [],
      errors: []
    };
    atomicWriteSync(stateFile, JSON.stringify(newState, null, 2));
    logDebug('session-end', 'State reset for new session');
  } catch (err) {
    logError('session-end', err, { operation: 'resetState' });
  }
}

try {
  logDebug('session-end', 'Starting session end processing');

  // Load current session state
  const state = loadState();

  if (state) {
    // Set end time
    state.endTime = new Date().toISOString();

    if (state.messages && state.messages.length > 0) {
      // Create backup before modifying log
      const logFile = getDefaultLogFilePath();
      if (existsSync(logFile)) {
        createBackup(logFile);
      }

      // Append to log with locking
      appendToLogWithLock(state);

      logDebug('session-end', 'Session saved', {
        messageCount: state.messages.length,
        model: state.model,
        platform: state.platform
      });
    }

    // Reset state for new session
    resetState();
  } else {
    logWarning('session-end', 'No session state found');
  }

} catch (err) {
  // Log error but continue - fail-safe design
  logError('session-end', err, { stack: err.stack });
}

// Always return continue: true
console.log(JSON.stringify({ continue: true }));
