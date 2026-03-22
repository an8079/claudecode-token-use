/**
 * Model Detection Module
 * SYNCHRONOUS model detection for each platform
 */

import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

/**
 * Detect the AI model being used on the current platform.
 * @param {string} platform - The detected platform from detectPlatform()
 * @returns {string} Model identifier (e.g., "claude-opus-4", "gpt-4", etc.)
 * @note SYNCHRONOUS - uses readFileSync to match hook call patterns
 */
export function detectModel(platform) {
  switch (platform) {
    case 'claude-code':
      return getClaudeModel();
    case 'codex':
      return getCodexModel();
    case 'gemini-cli':
      return getGeminiModel();
    case 'opencode':
      return getOpenCodeModel();
    default:
      return 'unknown';
  }
}

/**
 * Get the model identifier from Claude Code settings.
 * @returns {string} Model name or "unknown" if not found
 */
export function getClaudeModel() {
  try {
    const settingsPath = join(homedir(), '.claude', 'settings.json');
    if (existsSync(settingsPath)) {
      const settings = JSON.parse(readFileSync(settingsPath, 'utf-8'));
      return settings?.env?.ANTHROPIC_MODEL || 'unknown';
    }
  } catch {}
  return 'unknown';
}

/**
 * Get the model identifier from Codex (Cline) config.
 * @returns {string} Model name or "unknown" if not found
 */
export function getCodexModel() {
  try {
    // Check multiple possible config locations for Codex
    const configPaths = [
      join(homedir(), '.claude', 'settings.json'),
      join(homedir(), '.vscode', 'extensions', 'saoudrizwan.claude-dev-*-', 'config.json'),
      join(homedir(), '.config', 'codex', 'settings.json'),
      join(homedir(), '.cline', 'settings.json')
    ];

    for (const configPath of configPaths) {
      if (existsSync(configPath)) {
        const config = JSON.parse(readFileSync(configPath, 'utf-8'));
        if (config?.model) {
          return config.model;
        }
        if (config?.settings?.model) {
          return config.settings.model;
        }
      }
    }

    // Fallback: check environment variable
    if (process.env.CODEX_MODEL) {
      return process.env.CODEX_MODEL;
    }
    if (process.env.CLINE_MODEL) {
      return process.env.CLINE_MODEL;
    }
  } catch {}
  return 'unknown';
}

/**
 * Get the model identifier from Gemini CLI.
 * @returns {string} Model name or "unknown" if not found
 */
export function getGeminiModel() {
  try {
    // Check Gemini CLI config directory
    const configPaths = [
      join(homedir(), '.gemini', 'settings.json'),
      join(homedir(), '.gemini', 'config.json')
    ];

    for (const configPath of configPaths) {
      if (existsSync(configPath)) {
        const config = JSON.parse(readFileSync(configPath, 'utf-8'));
        if (config?.model) {
          return config.model;
        }
        if (config?.defaultModel) {
          return config.defaultModel;
        }
      }
    }

    // Fallback: check environment variable
    if (process.env.GEMINI_MODEL) {
      return process.env.GEMINI_MODEL;
    }
  } catch {}
  return 'unknown';
}

/**
 * Get the model identifier from OpenCode config.
 * @returns {string} Model name or "unknown" if not found
 */
export function getOpenCodeModel() {
  try {
    // Check OpenCode config directory
    const configPaths = [
      join(homedir(), '.config', 'opencode', 'config.json'),
      join(homedir(), '.opencode', 'settings.json')
    ];

    for (const configPath of configPaths) {
      if (existsSync(configPath)) {
        const config = JSON.parse(readFileSync(configPath, 'utf-8'));
        if (config?.model) {
          return config.model;
        }
        if (config?.defaultModel) {
          return config.defaultModel;
        }
      }
    }

    // Fallback: check environment variable
    if (process.env.OPENCODE_MODEL) {
      return process.env.OPENCODE_MODEL;
    }
  } catch {}
  return 'unknown';
}

export default { detectModel, getClaudeModel, getCodexModel, getGeminiModel, getOpenCodeModel };
