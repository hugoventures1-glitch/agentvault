import express from 'express';
import db, { logActivity, getAllLogs } from '../database/db';
import fs from 'fs';
import path from 'path';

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
  
  logActivity('FILE_READ', filePath, `Attempted to read: ${filePath}`);
  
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

app.listen(PORT, () => {
  console.log(`🔒 AgentVault proxy running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard will be at http://localhost:${PORT}/dashboard`);
});