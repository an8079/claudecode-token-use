/**
 * Token Parser Module
 * Unified token parsing with fallback for different platform formats
 */

/**
 * Parse token usage from a transcript line.
 * @param {string} line - Single line from transcript JSONL
 * @param {string} platform - Platform identifier for format-specific parsing
 * @returns {{ inputTokens: number, outputTokens: number, total: number }|null}
 *   - Returns null if parsing fails
 */
export function parseTranscriptLine(line, platform) {
  if (!line || !line.trim()) {
    return null;
  }

  try {
    const data = JSON.parse(line);

    // Platform-specific parsing
    switch (platform) {
      case 'claude-code':
        return extractClaudeTokens(data);
      case 'codex':
        return extractCodexTokens(data);
      case 'gemini-cli':
        return extractGeminiTokens(data);
      case 'opencode':
        return extractOpenCodeTokens(data);
      default:
        return extractGenericTokens(data);
    }
  } catch (e) {
    // Failed to parse JSON line
    return null;
  }
}

/**
 * Parse token usage from a complete transcript file content.
 * @param {string} content - Full transcript file content
 * @param {string} platform - Platform identifier
 * @returns {{ inputTokens: number, outputTokens: number, total: number, messageCount: number }}
 */
export function parseTranscriptFile(content, platform) {
  if (!content || !content.trim()) {
    return { inputTokens: 0, outputTokens: 0, total: 0, messageCount: 0 };
  }

  const lines = content.split('\n').filter(l => l.trim());
  let totalInput = 0;
  let totalOutput = 0;
  let messageCount = 0;

  for (const line of lines) {
    const tokens = parseTranscriptLine(line, platform);
    if (tokens && tokens.total > 0) {
      totalInput += tokens.inputTokens;
      totalOutput += tokens.outputTokens;
      messageCount++;
    }
  }

  return {
    inputTokens: totalInput,
    outputTokens: totalOutput,
    total: totalInput + totalOutput,
    messageCount
  };
}

/**
 * Extract tokens from Claude Code specific format.
 * @param {object} data - Parsed JSON from transcript
 * @returns {{ inputTokens: number, outputTokens: number, total: number }}
 */
export function extractClaudeTokens(data) {
  // Claude Code uses: usage.input_tokens / usage.output_tokens
  // or: usage.inputTokens / usage.outputTokens
  const usage = data?.usage;

  if (!usage) {
    return { inputTokens: 0, outputTokens: 0, total: 0 };
  }

  const inputTokens = usage.input_tokens || usage.inputTokens || 0;
  const outputTokens = usage.output_tokens || usage.outputTokens || 0;

  return {
    inputTokens: Number(inputTokens) || 0,
    outputTokens: Number(outputTokens) || 0,
    total: (Number(inputTokens) || 0) + (Number(outputTokens) || 0)
  };
}

/**
 * Extract tokens from Codex (Cline) specific format.
 * @param {object} data - Parsed JSON from transcript
 * @returns {{ inputTokens: number, outputTokens: number, total: number }}
 */
export function extractCodexTokens(data) {
  // Codex may use: prompt_tokens / completion_tokens
  // or: usage.prompt_tokens / usage.completion_tokens
  const usage = data?.usage || data;

  if (!usage) {
    return { inputTokens: 0, outputTokens: 0, total: 0 };
  }

  const inputTokens = usage.prompt_tokens || usage.promptTokens || usage.input_tokens || 0;
  const outputTokens = usage.completion_tokens || usage.completionTokens || usage.output_tokens || 0;

  return {
    inputTokens: Number(inputTokens) || 0,
    outputTokens: Number(outputTokens) || 0,
    total: (Number(inputTokens) || 0) + (Number(outputTokens) || 0)
  };
}

/**
 * Extract tokens from Gemini CLI specific format.
 * @param {object} data - Parsed JSON from transcript
 * @returns {{ inputTokens: number, outputTokens: number, total: number }}
 */
export function extractGeminiTokens(data) {
  // Gemini uses: usageMetadata.promptTokenCount / usageMetadata.candidatesTokenCount
  const usage = data?.usageMetadata || data?.usage || {};

  if (!usage) {
    return { inputTokens: 0, outputTokens: 0, total: 0 };
  }

  const inputTokens = usage.promptTokenCount || usage.prompt_tokens || 0;
  const outputTokens = usage.candidatesTokenCount || usage.completion_tokens || usage.output_tokens || 0;

  return {
    inputTokens: Number(inputTokens) || 0,
    outputTokens: Number(outputTokens) || 0,
    total: (Number(inputTokens) || 0) + (Number(outputTokens) || 0)
  };
}

/**
 * Extract tokens from OpenCode specific format.
 * @param {object} data - Parsed JSON from transcript
 * @returns {{ inputTokens: number, outputTokens: number, total: number }}
 */
export function extractOpenCodeTokens(data) {
  // OpenCode - use generic extraction as format is unknown
  return extractGenericTokens(data);
}

/**
 * Extract tokens from generic/alternative format.
 * @param {object} data - Parsed JSON
 * @returns {{ inputTokens: number, outputTokens: number, total: number }}
 */
export function extractGenericTokens(data) {
  if (!data) {
    return { inputTokens: 0, outputTokens: 0, total: 0 };
  }

  // Try multiple field names
  const inputTokens =
    data.input_tokens ||
    data.inputTokens ||
    data.prompt_tokens ||
    data.promptTokens ||
    data.promptTokenCount ||
    0;

  const outputTokens =
    data.output_tokens ||
    data.outputTokens ||
    data.completion_tokens ||
    data.completionTokens ||
    data.candidatesTokenCount ||
    0;

  return {
    inputTokens: Number(inputTokens) || 0,
    outputTokens: Number(outputTokens) || 0,
    total: (Number(inputTokens) || 0) + (Number(outputTokens) || 0)
  };
}

export default {
  parseTranscriptLine,
  parseTranscriptFile,
  extractClaudeTokens,
  extractCodexTokens,
  extractGeminiTokens,
  extractOpenCodeTokens,
  extractGenericTokens
};
