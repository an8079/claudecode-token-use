/**
 * Path Resolver Module
 * Cross-platform path resolution
 */

import { homedir, env } from 'os';
import { join, resolve } from 'path';
import { existsSync, readFileSync } from 'fs';

/**
 * Expand ~ to home directory cross-platform.
 * @param {string} path - Path with potential ~ prefix
 * @returns {string} Expanded absolute path
 */
export function expandHome(path) {
  if (path.startsWith('~')) {
    return join(homedir(), path.slice(1));
  }
  return resolve(path);
}

/**
 * Resolve the state directory for a given platform.
 * @param {string} platform - Platform identifier
 * @returns {string} Absolute path to state directory
 */
export function getStateDir(platform) {
  const home = homedir();

  switch (platform) {
    case 'claude-code':
    case 'codex':
      return join(home, '.claude');
    case 'gemini-cli':
      return join(home, '.gemini');
    case 'opencode':
      return join(home, '.config', 'opencode');
    default:
      return join(home, '.claude');
  }
}

/**
 * Resolve the session file path for a given platform and session ID.
 * @param {string} platform - Platform identifier
 * @param {string} sessionId - Session UUID
 * @returns {string} Absolute path to session file
 */
export function getSessionFilePath(platform, sessionId) {
  const stateDir = getStateDir(platform);
  return join(stateDir, `.token_tracker_session_${platform}.json`);
}

/**
 * Get the default session state file path.
 * @returns {string} Path to session state file
 */
export function getDefaultSessionFilePath() {
  return join(homedir(), '.claude', '.token_tracker_session.json');
}

/**
 * Get the log file path for token usage history.
 * @param {string} platform - Platform identifier
 * @returns {string} Path to log file
 */
export function getLogFilePath(platform) {
  const stateDir = getStateDir(platform);
  return join(stateDir, 'token_usage.json');
}

/**
 * Get the default log file path.
 * @returns {string} Path to log file
 */
export function getDefaultLogFilePath() {
  return join(homedir(), '.claude', 'token_usage.json');
}

/**
 * Resolve the transcript file path for token parsing.
 * @param {string} platform - Platform identifier
 * @returns {string|null} Absolute path to transcript file or null if not found
 */
export function getTranscriptPath(platform) {
  const home = homedir();

  switch (platform) {
    case 'claude-code':
    case 'codex': {
      // Try to get from settings.json first
      const settingsPath = join(home, '.claude', 'settings.json');
      if (existsSync(settingsPath)) {
        try {
          const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
          if (settings?.transcriptPath) {
            return expandHome(settings.transcriptPath);
          }
        } catch {}
      }
      // Default transcript location
      return join(home, '.claude', 'transcripts');
    }
    case 'gemini-cli':
      return join(home, '.gemini', 'transcripts');
    case 'opencode':
      return join(home, '.config', 'opencode', 'transcripts');
    default:
      return join(home, '.claude', 'transcripts');
  }
}

export default {
  expandHome,
  getStateDir,
  getSessionFilePath,
  getDefaultSessionFilePath,
  getLogFilePath,
  getDefaultLogFilePath,
  getTranscriptPath
};
