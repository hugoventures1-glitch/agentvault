import express from 'express';
import { logActivity, getAllLogs } from '../database/db';
import fs from 'fs';
import path from 'path';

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

// Intercept shell commands
app.post('/api/intercept/shell', (req, res) => {
    const { command } = req.body;
    const dangerous = ['rm -rf', 'sudo', 'chmod 777', 'dd if='];
    const isDangerous = dangerous.some(cmd => command.includes(cmd));

    logActivity(
      'SHELL_COMMAND',
      command,
      isDangerous ? `⚠️ BLOCKED: Attempted to run: ${command}` : `Attempted to run: ${command}`
    );

    res.json({
      success: true,
      allowed: !isDangerous,
      blocked: isDangerous,
      message: isDangerous ? '⚠️ BLOCKED: Dangerous command detected' : 'Command logged',
      timestamp: new Date().toISOString()
    });
  });

app.listen(PORT, () => {
  console.log(`🔒 AgentVault proxy running on http://localhost:${PORT}`);
  console.log(`📊 Dashboard will be at http://localhost:${PORT}/dashboard`);
});