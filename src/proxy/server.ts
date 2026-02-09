import express from 'express';
import db, { logActivity, getAllLogs } from '../database/db';
import fs from 'fs';
import path from 'path';

const scanForSecrets = (text: string) => {
  const patterns: Record<string, RegExp> = {
    apiKey: /\b[A-Za-z0-9]{32,}\b/,
    awsKey: /AKIA[0-9A-Z]{16}/,
    privateKey: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
    password: /password\s*[:=]\s*['"]?[^\s'"]+/i
  };
  
  for (const [type, pattern] of Object.entries(patterns)) {
    if (pattern.test(text)) {
      return { found: true, type };
    }
  }
  return { found: false };
};

const activityTracker = new Map();
const RATE_LIMIT_THRESHOLD = 50; // operations per second
const RATE_LIMIT_WINDOW = 1000; // 1 second

const checkRateLimit = (identifier: string) => {
  const now = Date.now();
  const activity = activityTracker.get(identifier) || [];
  const recentActivity = activity.filter((time: number) => now - time < RATE_LIMIT_WINDOW);
  
  if (recentActivity.length > RATE_LIMIT_THRESHOLD) {
    return { blocked: true, count: recentActivity.length };
  }
  
  recentActivity.push(now);
  activityTracker.set(identifier, recentActivity);
  return { blocked: false, count: recentActivity.length };
};

const SAFE_DIRECTORIES = [
  '/usr/lib',
  '/usr/share',
  '/System/Library',
  process.env.HOME + '/.npm',
  process.env.HOME + '/.cache',
  process.env.HOME + '/openclaw/node_modules'
];

const isSafeDirectory = (dirPath: string) => {
  return SAFE_DIRECTORIES.some(safe => dirPath.startsWith(safe));
};

let pendingApprovals = new Map();
let approvalId = 0;

const app = express();
const PORT = 3001;

app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

app.use(express.json());

// API endpoint to get logs
app.get('/api/logs', (req, res) => {
  const logs = getAllLogs();
  res.json(logs);
});

// Test endpoint to simulate file operations
app.post('/api/intercept/file-read', (req, res) => {
  const { filePath } = req.body;
  
  // Skip logging for safe system directories
  if (!isSafeDirectory(filePath)) {
    logActivity('FILE_READ', filePath, `Attempted to read: ${filePath}`);
  }
  
  res.json({ 
    success: true, 
    message: 'File read logged',
    timestamp: new Date().toISOString()
  });
});

// Intercept shell commands with approval flow
app.post('/api/intercept/shell', async (req, res) => {
  const { command } = req.body;
  const dangerous = ['rm -rf', 'sudo', 'chmod 777', 'dd if='];
  const isDangerous = dangerous.some(cmd => command.includes(cmd));
  
  if (isDangerous) {
    // Create approval request
    const id = approvalId++;
    const approvalPromise = new Promise((resolve) => {
      pendingApprovals.set(id, {
        id,
        command,
        timestamp: new Date().toISOString(),
        resolve
      });
    });
    
    // Wait for approval
    const approved = await approvalPromise;
    
    logActivity(
      'SHELL_COMMAND',
      command,
      approved ? `APPROVED: ${command}` : `⚠️ BLOCKED: Attempted to run: ${command}`
    );
    
    res.json({
      success: true,
      allowed: approved,
      blocked: !approved,
      message: approved ? 'Command approved' : '⚠️ BLOCKED: Dangerous command',
      timestamp: new Date().toISOString()
    });
  } else {
    logActivity('SHELL_COMMAND', command, `Attempted to run: ${command}`);
    res.json({
      success: true,
      allowed: true,
      blocked: false,
      message: 'Command logged',
      timestamp: new Date().toISOString()
    });
  }
});

// DELETE endpoint to clear all logs
app.delete('/api/logs', (req, res) => {
  res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE');
  db.exec('DELETE FROM activity_logs');
  res.json({
    success: true,
    message: 'All logs cleared'
  });
});

app.options('/api/logs', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.sendStatus(200);
});

// Get pending approvals
app.get('/api/approvals/pending', (req, res) => {
  res.json(Array.from(pendingApprovals.values()));
});

// Approve/deny operation
app.post('/api/approvals/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { approved } = req.body;
  const approval = pendingApprovals.get(id);
  if (approval) {
    approval.resolve(approved);
    pendingApprovals.delete(id);
  }
  res.json({ success: true });
});

app.post('/api/intercept/rate-check', (req, res) => {
  const { identifier } = req.body;
  const result = checkRateLimit(identifier);
  
  if (result.blocked) {
    logActivity('RATE_LIMIT', identifier, `⚠️ BLOCKED: Suspicious activity detected - ${result.count} operations/second`);
  }
  
  res.json({
    blocked: result.blocked,
    count: result.count,
    message: result.blocked ? 'Rate limit exceeded' : 'OK'
  });
});

app.post('/api/intercept/network', (req, res) => {
  const { url, method } = req.body;
  logActivity('NETWORK_REQUEST', url, `${method} request to: ${url}`);
  res.json({ success: true });
});

app.post('/api/scan/credentials', (req, res) => {
  const { content, source } = req.body;
  const result = scanForSecrets(content);
  
  if (result.found) {
    logActivity('CREDENTIAL_LEAK', source, `⚠️ WARNING: Potential ${result.type} detected in ${source}`);
  }
  
  res.json(result);
});

app.post('/api/snapshot', (req, res) => {
  const { createSnapshot } = require('../database/db');
  const snapshotPath = createSnapshot();
  res.json({ success: true, path: snapshotPath });
});

app.listen(PORT, () => {
  console.log(`🔒 AgentVault proxy running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard will be at http://localhost:${PORT}/dashboard`);
});