// Token Usage Display Script
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const HOME = homedir();
const SESSION_FILE = join(HOME, '.claude', '.token_tracker_session.json');
const LOG_FILE = join(HOME, '.claude', 'token_usage.json');

function displayCurrentSession() {
  console.log('## Current Session\n');

  if (!existsSync(SESSION_FILE)) {
    console.log('No current session data found.');
    return;
  }

  try {
    const s = JSON.parse(readFileSync(SESSION_FILE, 'utf-8'));
    console.log('**Platform**:', s.platform || 'unknown');
    console.log('**Model**:', s.model || 'unknown');
    console.log('**Started**:', s.startTime ? new Date(s.startTime).toLocaleString() : 'unknown');

    if (s.messages && s.messages.length > 0) {
      const ti = s.messages.reduce((a, m) => a + (m.inputTokens || 0), 0);
      const to = s.messages.reduce((a, m) => a + (m.outputTokens || 0), 0);
      console.log('**Messages**:', s.messages.length);
      console.log('**Input Tokens**:', ti.toLocaleString());
      console.log('**Output Tokens**:', to.toLocaleString());
      console.log('**Total**:', (ti + to).toLocaleString());
    } else {
      console.log('No token usage recorded yet.');
    }

    if (s.errors && s.errors.length > 0) {
      console.log('**Errors**:', s.errors.length, 'recorded');
    }
  } catch (err) {
    console.log('Error reading session:', err.message);
  }
}

function displayHistoricalSessions() {
  console.log('\n## Historical Sessions\n');

  if (!existsSync(LOG_FILE)) {
    console.log('No historical data found.');
    return;
  }

  try {
    const log = JSON.parse(readFileSync(LOG_FILE, 'utf-8'));
    const sessions = (log.sessions || []).slice(0, 20);

    if (sessions.length === 0) {
      console.log('No historical sessions found.');
      return;
    }

    sessions.forEach((s, i) => {
      console.log(`**Session ${i + 1}**`);
      console.log('  Platform:', s.platform || 'unknown');
      console.log('  Started:', s.startTime ? new Date(s.startTime).toLocaleString() : 'unknown');
      console.log('  Model:', s.model || 'unknown');

      if (s.messages && s.messages.length > 0) {
        const ti = s.messages.reduce((a, m) => a + (m.inputTokens || 0), 0);
        const to = s.messages.reduce((a, m) => a + (m.outputTokens || 0), 0);
        console.log('  Messages:', s.messages.length);
        console.log('  Input:', ti.toLocaleString(), 'tokens');
        console.log('  Output:', to.toLocaleString(), 'tokens');
        console.log('  Total:', (ti + to).toLocaleString(), 'tokens');
      } else {
        console.log('  No messages recorded.');
      }

      if (s.errors && s.errors.length > 0) {
        console.log('  Errors:', s.errors.length);
      }
      console.log('');
    });

    console.log('---');
    console.log('Showing', sessions.length, 'of ' + (log.sessions || []).length, 'total sessions');
  } catch (err) {
    console.log('Error reading history:', err.message);
  }
}

displayCurrentSession();
displayHistoricalSessions();
