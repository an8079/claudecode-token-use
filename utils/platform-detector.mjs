/**
 * Platform Detection Module
 * Multi-signal detection based on environment variables, paths, and config files
 */

import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

/**
 * Detect the current platform based on environment variables, paths, and config files.
 * @returns {{ platform: string, confidence: number, method: string }}
 *   - platform: "claude-code" | "codex" | "gemini-cli" | "opencode" | "unknown"
 *   - confidence: 0-1 score indicating detection reliability
 *   - method: "env" | "path" | "config" | "fallback"
 */
export function detectPlatform() {
  // Priority 1: Environment variables (highest confidence)
  const envPlatform = detectFromEnv();
  if (envPlatform) {
    return { platform: envPlatform, confidence: 0.9, method: 'env' };
  }

  // Priority 2: Path-based detection
  const pathPlatform = detectFromPath();
  if (pathPlatform) {
    return { platform: pathPlatform, confidence: 0.7, method: 'path' };
  }

  // Priority 3: Config file detection
  const configPlatform = detectFromConfig();
  if (configPlatform) {
    return { platform: configPlatform, confidence: 0.5, method: 'config' };
  }

  // Fallback: Unknown
  return { platform: 'unknown', confidence: 0, method: 'fallback' };
}

/**
 * Detect platform from environment variables
 * @returns {string|null}
 */
function detectFromEnv() {
  const env = process.env;

  // Claude Code
  if (env.CLAUDE_CODE === '1' || env.CLAUDE_SESSION_ID) {
    return 'claude-code';
  }

  // Codex (Cline)
  if (env.CODEX === '1' || env.CLINE === '1' || env.CLINE_ROOT) {
    return 'codex';
  }

  // Gemini CLI
  if (env.GEMINI_CLI === '1' || env.GEMINI_HOME) {
    return 'gemini-cli';
  }

  // OpenCode
  if (env.OPENCODE === '1' || env.OPENCODE_ROOT) {
    return 'opencode';
  }

  return null;
}

/**
 * Detect platform from path existence
 * @returns {string|null}
 */
function detectFromPath() {
  const home = homedir();

  // Claude Code config directory
  if (existsSync(join(home, '.claude', 'settings.json'))) {
    return 'claude-code';
  }

  // Gemini CLI config directory
  if (existsSync(join(home, '.gemini', 'settings.json'))) {
    return 'gemini-cli';
  }

  // OpenCode config directory
  if (existsSync(join(home, '.config', 'opencode', 'config.json'))) {
    return 'opencode';
  }

  return null;
}

/**
 * Detect platform from config file content
 * @returns {string|null}
 */
function detectFromConfig() {
  const home = homedir();

  // Check Claude Code settings for platform indicator
  const claudeSettings = join(home, '.claude', 'settings.json');
  if (existsSync(claudeSettings)) {
    try {
      const settings = JSON.parse(readFileSync(claudeSettings, 'utf-8'));
      if (settings?.platform) {
        return settings.platform;
      }
    } catch {}
  }

  return null;
}

export default { detectPlatform };
