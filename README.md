# 🔒 AgentVault

**Security layer for AI agents - see and control everything they do**

## What is this?

AgentVault is a security proxy that wraps AI agents (like OpenClaw) and gives you real-time visibility and control over their actions.

## Features

✅ **Real-time monitoring** - See every file read, shell command, and API call  
✅ **Dangerous command blocking** - Automatically blocks `rm -rf`, `sudo`, and other risky commands  
✅ **Activity logging** - SQLite database stores complete audit trail  
✅ **Clean dashboard** - Web UI shows all activity in real-time  

## What I built tonight (40 minutes)

- Node.js/TypeScript proxy server that intercepts agent operations
- SQLite logging system
- Next.js dashboard with real-time updates
- Dangerous command detection and blocking
- Visual indicators for blocked actions

## Demo

🔴 Blocked commands show in RED with warning badges  
🟣 Shell commands tracked separately from file operations  
🔵 File reads logged with full paths  

## Tech Stack

- **Proxy**: Node.js, Express, TypeScript, SQLite
- **Dashboard**: Next.js 14, Tailwind CSS, React
- **Dev tools**: Cursor IDE, tsx, nodemon

## What's Next

Week 1: Real file system interception (not just simulation)  
Week 2: Credential encryption vault  
Week 3: Skill scanner for malicious code detection  
Week 4: Launch on HackerNews  

---

Built in one night. First commit to potential $10B security infrastructure company.