# Token Usage Tracker

一个用于追踪 Claude Code、Codex 和 Gemini CLI 模型使用token的插件。

## 功能特性

- 自动记录每次会话使用的模型
- 追踪每个消息的 input/output tokens
- 历史记录保存在 JSON 文件中
- 使用 `/token_use` 命令查看使用情况

## 支持的平台

- Claude Code
- Codex (Cline)
- Gemini CLI
- OpenCode (`~/.config/opencode/`)

## 数据字段

### Session Data (schemaVersion: 1.1)

每个会话包含以下字段：

```json
{
  "schemaVersion": "1.1",
  "platform": "claude-code",
  "model": "claude-sonnet-4-6",
  "startTime": "2026-03-20T10:00:00.000Z",
  "endTime": "2026-03-20T12:30:00.000Z",
  "messages": [
    {
      "timestamp": "2026-03-20T10:05:00.000Z",
      "inputTokens": 1500,
      "outputTokens": 800,
      "totalTokens": 2300
    }
  ],
  "errors": [
    {
      "type": "track-usage",
      "message": "Failed to read transcript",
      "timestamp": "2026-03-20T10:10:00.000Z"
    }
  ]
}
```

### 新增字段说明

| 字段 | 类型 | 描述 |
|------|------|------|
| `schemaVersion` | string | 数据格式版本 (1.1) |
| `platform` | string | 平台标识: claude-code, codex, gemini-cli, opencode, unknown |
| `errors` | array | 会话期间发生的错误列表 |

## Schema 版本说明

- **v1.0**: 初始版本，只有 startTime, model, messages
- **v1.1**: 新增 platform, errors, schemaVersion 字段

数据文件会自动迁移到最新版本。

## 错误处理

- 所有 hooks 在出错时返回 `{ continue: true }`
- 错误会记录到 stderr 和 session.errors 数组中
- 使用文件锁和原子写入防止数据损坏

## 安装

### 方法一：复制文件（推荐）

1. 将整个 `token-usage-tracker` 文件夹复制到对应平台的插件目录：

**Claude Code:**
```
Windows: C:\Users\你的用户名\.claude\plugins\
Linux/Mac: ~/.claude/plugins/
```

**Codex (Cline):**
```
Windows: C:\Users\你的用户名\.claude\plugins\
Linux/Mac: ~/.claude/plugins/
```

**Gemini CLI:**
```
Windows: C:\Users\你的用户名\.gemini\plugins\
Linux/Mac: ~/.gemini/plugins/
```

**OpenCode:**
```
Windows: C:\Users\你的用户名\.config\opencode\plugins\
Linux/Mac: ~/.config/opencode/plugins/
```

2. 重启 Claude Code/Codex/Gemini CLI

### 方法二：符号链接

```bash
# Windows (PowerShell)
New-Item -ItemType SymbolicLink -Path "$env:USERPROFILE\.claude\plugins\token-usage-tracker" -Target "F:\AI项目\token-usage-tracker"

# Linux/Mac
ln -s "/path/to/token-usage-tracker" ~/.claude/plugins/token-usage-tracker
```

## 使用方法

### 查看 Token 使用情况

在 Claude Code/Codex/Gemini CLI 中输入：

```
/token_use
```

### 数据文件位置

- **当前会话**: `~/.claude/.token_tracker_session.json`
- **历史记录**: `~/.claude/token_usage.json`

## 故障排除

### 看不到使用数据

1. 确认插件已正确安装
2. 检查数据文件是否存在
3. 查看是否有错误记录在 errors 字段中

### 平台检测失败

- 确保设置了相应的环境变量 (CLAUDE_CODE, CODEX, GEMINI_CLI, OPENCODE)
- 或者确保配置文件存在于正确的位置

### 文件权限错误

- 确保插件目录有写入权限
- 检查数据文件是否被其他进程锁定
