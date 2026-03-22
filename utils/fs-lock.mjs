/**
 * File Lock Module
 * File locking mechanism for concurrent access
 */

import { writeFileSync, readFileSync, existsSync, unlinkSync, mkdirSync, renameSync } from 'fs';
import { dirname } from 'path';

const DEFAULT_TIMEOUT_MS = 5000;
const LOCK_EXTENSION = '.lock';
const LOCK_PID = process.pid;
const LOCK_TIMESTAMP = Date.now();

/**
 * Acquire a file lock for exclusive access.
 * @param {string} lockPath - Path to lock file
 * @param {number} [timeoutMs=5000] - Maximum wait time in milliseconds
 * @returns {Promise<boolean>}
 *   - true if lock acquired
 *   - false if timeout
 * @throws {Error} If lock cannot be created (permissions, etc.)
 */
export async function acquireLock(lockPath, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const startTime = Date.now();

  // Ensure directory exists
  const dir = dirname(lockPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  while (true) {
    // Check for timeout
    if (Date.now() - startTime >= timeoutMs) {
      return false;
    }

    // Try to create lock file atomically
    try {
      if (!existsSync(lockPath)) {
        // Write lock file with PID and timestamp
        writeFileSync(lockPath, JSON.stringify({
          pid: LOCK_PID,
          timestamp: LOCK_TIMESTAMP,
          createdAt: new Date().toISOString()
        }), { flag: 'wx' });
        return true;
      }
    } catch (err) {
      // Lock file exists, wait and retry
      // Check if lock is stale (older than 30 seconds)
      try {
        const lockContent = JSON.parse(readFileSync(lockPath, 'utf-8'));
        const lockAge = Date.now() - (lockContent.timestamp || 0);
        if (lockAge > 30000) {
          // Lock is stale, remove it
          try {
            unlinkSync(lockPath);
          } catch {}
        }
      } catch {}
    }

    // Wait before retry
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

/**
 * Release a file lock.
 * @param {string} lockPath - Path to lock file
 * @returns {Promise<void>}
 */
export async function releaseLock(lockPath) {
  try {
    if (existsSync(lockPath)) {
      // Verify we own the lock before releasing
      try {
        const lockContent = JSON.parse(readFileSync(lockPath, 'utf-8'));
        if (lockContent.pid === LOCK_PID) {
          unlinkSync(lockPath);
        }
      } catch {}
    }
  } catch (err) {
    // Ignore errors on release
  }
}

/**
 * Execute a function with file locking.
 * @param {string} lockPath - Path to lock file
 * @param {Function} fn - Async function to execute while locked
 * @param {number} [timeoutMs=5000] - Maximum wait time
 * @returns {Promise<any>} Result of the function
 */
export async function withLock(lockPath, fn, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const acquired = await acquireLock(lockPath, timeoutMs);

  if (!acquired) {
    throw new Error(`Failed to acquire lock: ${lockPath}`);
  }

  try {
    return await fn();
  } finally {
    await releaseLock(lockPath);
  }
}

/**
 * Perform atomic write using temp file + rename.
 * @param {string} targetPath - Final file path
 * @param {string} content - Content to write
 * @returns {Promise<void>}
 */
export async function atomicWrite(targetPath, content) {
  // Ensure directory exists
  const dir = dirname(targetPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  // Write to temp file first
  const tempPath = targetPath + '.tmp.' + Date.now();
  writeFileSync(tempPath, content, 'utf-8');

  // Atomically rename temp file to target
  renameSync(tempPath, targetPath);
}

/**
 * Synchronous version of atomicWrite for hook compatibility.
 * @param {string} targetPath - Final file path
 * @param {string} content - Content to write
 */
export function atomicWriteSync(targetPath, content) {
  // Ensure directory exists
  const dir = dirname(targetPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  // Write to temp file first
  const tempPath = targetPath + '.tmp.' + Date.now();
  writeFileSync(tempPath, content, 'utf-8');

  // Atomically rename temp file to target
  renameSync(tempPath, targetPath);
}

export default { acquireLock, releaseLock, withLock, atomicWrite, atomicWriteSync };
