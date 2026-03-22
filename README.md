---
name: token-use
description: View token usage history and current session stats
argument-hint: ""
level: 2
---

# Token Usage Tracker

## Current Session

Your current session information is stored in:
- `~/.claude/.token_tracker_session.json`

## Historical Data

Token usage history is stored in:
- `~/.claude/token_usage.json`

## How It Works

The plugin tracks token usage through Claude Code hooks:

1. **SessionStart** - Records session start time, platform, and model
2. **UserPromptSubmit** - Tracks token usage for each message
3. **SessionEnd** - Saves accumulated usage to the JSON log file

## Data Format

Each session in the JSON file contains:
```json
{
  "schemaVersion": "1.1",
  "platform": "claude-code",
  "model": "claude-sonnet-4-6",
  "startTime": "2026-03-20T10:30:00.000Z",
  "endTime": "2026-03-20T12:30:00.000Z",
  "messages": [
    {
      "timestamp": "2026-03-20T10:30:15.000Z",
      "inputTokens": 1500,
      "outputTokens": 800,
      "totalTokens": 2300
    }
  ],
  "errors": []
}
```

### Schema Versions

| Version | Fields |
|---------|--------|
| 1.0 | startTime, model, messages |
| 1.1 | schemaVersion, platform, errors (current) |

Data files are automatically migrated on read.

## Supported Platforms

- Claude Code
- Codex (Cline)
- Gemini CLI
- OpenCode

### Platform Detection

The plugin detects platforms using:
1. Environment variables (CLAUDE_CODE, CODEX, GEMINI_CLI, OPENCODE)
2. Config file paths (~/.claude, ~/.gemini, ~/.config/opencode)
3. Settings file content

## Troubleshooting

### No Usage Data Showing

1. Verify plugin is installed correctly
2. Check if data files exist:
   - `~/.claude/.token_tracker_session.json`
   - `~/.claude/token_usage.json`
3. Check for errors in the session's `errors` field

### Platform Detection Issues

- Ensure appropriate environment variables are set
- Or ensure config files exist in expected locations:
  - Claude Code: `~/.claude/settings.json`
  - Gemini CLI: `~/.gemini/settings.json`
  - OpenCode: `~/.config/opencode/config.json`

### File Permission Errors

- Ensure plugin directory has write permissions
- Check if data files are locked by another process
- Backup files may indicate write conflicts

### Message Limit

- Maximum 1000 messages per session (FIFO eviction)
- Older messages are automatically removed when limit is reached

### Viewing Logs

Debug mode can be enabled with:
```bash
DEBUG=true /token_use
```

Errors are logged to stderr and can be viewed in console output.
