const fs = require('fs');
const path = require('path');
const config = require('./config');

// One line per event, easy to search with grep:
// 2026-11-17T15:04:05.123Z INFO  POST /api/jobs 201 12ms
let fileReady = false;
if (config.logFile) {
  try {
    fs.mkdirSync(path.dirname(config.logFile), { recursive: true });
    fileReady = true;
  } catch (err) {
    console.error(`${new Date().toISOString()} WARN  Cannot create log folder for ${config.logFile}: ${err.code}`);
  }
}

function write(level, message) {
  const line = `${new Date().toISOString()} ${level.padEnd(5)} ${message}`;
  (level === 'ERROR' ? console.error : console.log)(line);
  if (fileReady) {
    try {
      fs.appendFileSync(config.logFile, line + '\n');
    } catch (err) {
      fileReady = false; // warn once, then keep logging to the screen only
      console.error(`${new Date().toISOString()} WARN  Cannot write to ${config.logFile}: ${err.code}`);
    }
  }
}

module.exports = {
  info: (msg) => write('INFO', msg),
  warn: (msg) => write('WARN', msg),
  error: (msg) => write('ERROR', msg),
};
