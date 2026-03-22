// Track Usage Hook - Called on each user message to track tokens
import { writeFileSync, existsSync, readFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

// Import utilities
import { getDefaultSessionFilePath, getTranscriptPath } from '../utils/path-resolver.mjs';
import { parseTranscriptLine, parseTranscriptFile } from '../utils/token-parser.mjs';
import { validateUserPromptSubmit } from '../utils/validator.mjs';
import { migrateSession } from '../utils/schema-migration.mjs';
import { logError, logWarning, logDebug } from '../utils/error-handler.mjs';

// Constants
const MAX_MESSAGES = 1000;

function loadState() {
  const stateFile = getDefaultSessionFilePath();
  try {
    if (existsSync(stateFile)) {
      const data = readFileSync(stateFile, 'utf-8');
      const parsed = JSON.parse(data);
      // Apply migration if needed
      return migrateSession(parsed);
    }
  } catch (err) {
    logWarning('track-usage', 'Failed to load state, creating new', { error: err.message });
  }
  return {
    schemaVersion: '1.1',
    platform: 'unknown',
    model: 'unknown',
    startTime: new Date().toISOString(),
    messages: [],
    errors: []
  };
}

function saveState(state) {
  const stateFile = getDefaultSessionFilePath();
  const content = JSON.stringify(state, null, 2);
  // Use temp file + rename for atomic write
  const tempPath = stateFile + '.tmp.' + Date.now();
  try {
    writeFileSync(tempPath, content, 'utf-8');
    // Rename atomically
    require('fs').renameSync(tempPath, stateFile);
  } catch (err) {
    // Fallback to direct write
    try {
      writeFileSync(stateFile, content, 'utf-8');
    } catch (writeErr) {
      logError('track-usage', writeErr, { operation: 'saveState' });
    }
  }
}

function getLastUsageFromTranscript(platform) {
  const transcriptDir = getTranscriptPath(platform);
  if (!transcriptDir) {
    logDebug('track-usage', 'No transcript path found');
    return null;
  }

  try {
    const fs = require('fs');

    // Try to find the latest transcript file
    if (!existsSync(transcriptDir)) {
      logDebug('track-usage', 'Transcript directory not found', { path: transcriptDir });
      return null;
    }

    const files = fs.readdirSync(transcriptDir)
      .filter(f => f.endsWith('.jsonl') || f.endsWith('.json'))
      .map(f => ({
        name: f,
        path: join(transcriptDir, f),
        mtime: fs.statSync(join(transcriptDir, f)).mtime.getTime()
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (files.length === 0) {
      logDebug('track-usage', 'No transcript files found');
      return null;
    }

    // Read the latest transcript file
    const latestFile = files[0];
    const content = readFileSync(latestFile.path, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());

    // Find the last entry with usage
    for (let i = lines.length - 1; i >= 0; i--) {
      const tokens = parseTranscriptLine(lines[i], platform);
      if (tokens && tokens.total > 0) {
        logDebug('track-usage', 'Found token usage in transcript', tokens);
        return tokens;
      }
    }

    logDebug('track-usage', 'No token usage found in latest transcript');
    return null;

  } catch (err) {
    logError('track-usage', err, { operation: 'getLastUsageFromTranscript', transcriptDir });
    return null;
  }
}

function enforceMessageLimit(messages, maxMessages) {
  if (messages.length > maxMessages) {
    logWarning('track-usage', 'Message limit exceeded, removing oldest messages', {
      current: messages.length,
      max: maxMessages,
      removing: messages.length - maxMessages
    });
    // FIFO eviction - remove oldest messages
    return messages.slice(messages.length - maxMessages);
  }
  return messages;
}

try {
  // Validate event args (permissive - may not have args)
  const validation = validateUserPromptSubmit({});
  if (!validation.valid) {
    logWarning('track-usage', 'Invalid event args', { errors: validation.errors });
  }

  // Load current state
  const state = loadState();
  const platform = state.platform || 'unknown';

  logDebug('track-usage', 'Processing track-usage hook', { platform, messageCount: state.messages.length });

  // Get token usage from transcript
  const usage = getLastUsageFromTranscript(platform);

  if (usage && usage.total > 0) {
    // Add new message to state
    state.messages.push({
      timestamp: new Date().toISOString(),
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.total
    });

    // Enforce MAX_MESSAGES limit (FIFO eviction)
    state.messages = enforceMessageLimit(state.messages, MAX_MESSAGES);

    logDebug('track-usage', 'Added token usage', { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens });
  }

  // Save state
  saveState(state);

} catch (err) {
  // Log error but continue - fail-safe design
  logError('track-usage', err, { stack: err.stack });

  // Try to record error in state
  try {
    const state = loadState();
    if (!state.errors) {
      state.errors = [];
    }
    state.errors.push({
      type: 'track-usage',
      message: err.message,
      timestamp: new Date().toISOString()
    });
    saveState(state);
  } catch (stateErr) {
    // Cannot record error
  }
}

// Always return continue: true
console.log(JSON.stringify({ continue: true }));
