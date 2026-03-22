---
name: token-use
description: 查看 Token 使用历史和当前会话统计
argument-hint: ""
level: 2
---

# Token 使用量追踪器

## 当前会话

当前会话信息存储在：
- `~/.claude/.token_tracker_session.json`

## 历史数据

Token 使用历史存储在：
- `~/.claude/token_usage.json`

## 工作原理

插件通过 Claude Code 钩子追踪 Token 使用量：

1. **SessionStart** - 记录会话开始时间、平台和模型
2. **UserPromptSubmit** - 追踪每条消息的 Token 使用量
3. **SessionEnd** - 将累计使用量保存到 JSON 日志文件

## 数据格式

JSON 文件中的每条会话包含：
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

### 数据版本

| 版本 | 字段 |
|------|------|
| 1.0 | startTime, model, messages |
| 1.1 | schemaVersion, platform, errors（当前版本） |

数据文件在读取时自动迁移。

## 支持的平台

- Claude Code
- Codex (Cline)
- Gemini CLI
- OpenCode

### 平台检测

插件通过以下方式检测平台：
1. 环境变量（CLAUDE_CODE, CODEX, GEMINI_CLI, OPENCODE）
2. 配置文件路径（~/.claude, ~/.gemini, ~/.config/opencode）
3. 设置文件内容

## 故障排除

### 没有显示使用数据

1. 确认插件安装正确
2. 检查数据文件是否存在：
   - `~/.claude/.token_tracker_session.json`
   - `~/.claude/token_usage.json`
3. 检查会话中 `errors` 字段的错误信息

### 平台检测问题

- 确保设置了相应的环境变量
- 或确保配置文件存在于预期位置：
  - Claude Code: `~/.claude/settings.json`
  - Gemini CLI: `~/.gemini/settings.json`
  - OpenCode: `~/.config/opencode/config.json`

### 文件权限错误

- 确保插件目录有写权限
- 检查数据文件是否被其他进程锁定
- 备份文件可能表示写入冲突

### 消息数量限制

- 每个会话最多 1000 条消息（FIFO 淘汰）
- 超过限制时自动移除旧消息

### 查看日志

启用调试模式：
```bash
DEBUG=true /token_use
```

错误会记录到 stderr，可在控制台输出中查看。
