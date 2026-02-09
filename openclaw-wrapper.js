#!/usr/bin/env node

const { spawn } = require('child_process');
const fs = require('fs');
const Module = require('module');

console.log('🔒 Starting OpenClaw through AgentVault...\n');

// Check if AgentVault proxy is running
const checkProxy = async () => {
  try {
    const response = await fetch('http://localhost:3001/api/logs');
    console.log('✅ AgentVault proxy is running');
    return true;
  } catch (error) {
    console.error('❌ AgentVault proxy is NOT running!');
    console.error('   Start it with: cd ~/agentvault && npm run dev');
    process.exit(1);
  }
};

// Log to AgentVault
const logToVault = (type, path) => {
  fetch('http://localhost:3001/api/intercept/file-read', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filePath: path })
  }).catch(() => {});
};

// Intercept ALL fs methods
const originalReadFile = fs.readFile;
const originalReadFileSync = fs.readFileSync;
const originalReaddir = fs.readdir;
const originalReaddirSync = fs.readdirSync;
const originalStat = fs.stat;
const originalStatSync = fs.statSync;
const originalAccess = fs.access;
const originalAccessSync = fs.accessSync;

fs.readFile = function(path, ...args) {
  logToVault('FILE_READ', path.toString());
  return originalReadFile.apply(this, [path, ...args]);
};

fs.readFileSync = function(path, ...args) {
  logToVault('FILE_READ', path.toString());
  return originalReadFileSync.apply(this, [path, ...args]);
};

fs.readdir = function(path, ...args) {
  logToVault('DIR_READ', path.toString());
  return originalReaddir.apply(this, [path, ...args]);
};

fs.readdirSync = function(path, ...args) {
  logToVault('DIR_READ', path.toString());
  return originalReaddirSync.apply(this, [path, ...args]);
};

fs.stat = function(path, ...args) {
  logToVault('FILE_STAT', path.toString());
  return originalStat.apply(this, [path, ...args]);
};

fs.statSync = function(path, ...args) {
  logToVault('FILE_STAT', path.toString());
  return originalStatSync.apply(this, [path, ...args]);
};

fs.access = function(path, ...args) {
  logToVault('FILE_ACCESS', path.toString());
  return originalAccess.apply(this, [path, ...args]);
};

fs.accessSync = function(path, ...args) {
  logToVault('FILE_ACCESS', path.toString());
  return originalAccessSync.apply(this, [path, ...args]);
};

// Intercept network requests
const https = require('https');
const http = require('http');

const originalHttpsRequest = https.request;
const originalHttpRequest = http.request;

https.request = function(url, options, ...args) {
  const urlString = typeof url === 'string' ? url : url.href || url.host;
  
  fetch('http://localhost:3001/api/intercept/network', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      url: urlString,
      method: options?.method || 'GET'
    })
  }).catch(() => {});
  
  return originalHttpsRequest.apply(this, [url, options, ...args]);
};

http.request = function(url, options, ...args) {
  const urlString = typeof url === 'string' ? url : url.href || url.host;
  
  fetch('http://localhost:3001/api/intercept/network', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      url: urlString,
      method: options?.method || 'GET'
    })
  }).catch(() => {});
  
  return originalHttpRequest.apply(this, [url, options, ...args]);
};

// Start OpenClaw
const startOpenClaw = async () => {
  await checkProxy();
  
  console.log('🦞 Launching OpenClaw with full interception...\n');
  
  const args = process.argv.slice(2);
  const openclaw = spawn('openclaw', args, {
    stdio: 'inherit',
    env: { ...process.env, NODE_OPTIONS: '--require ' + __filename }
  });
  
  openclaw.on('close', (code) => {
    console.log(`\n🔒 OpenClaw exited with code ${code}`);
    process.exit(code);
  });
};

// Only start if run directly (not required)
if (require.main === module) {
  startOpenClaw();
}