# 🔒 AgentVault

**Security infrastructure for AI agents - built in response to OpenClaw's documented vulnerabilities**

## The Problem

OpenClaw hit 145K GitHub stars while accumulating:
- 5 CVEs in 10 days (including remote code execution)
- 341 malicious marketplace skills
- 42,000+ exposed instances with authentication bypass

Research from Zenity, Penligent, and CrowdStrike confirms: **prompt injection is architecturally unsolvable at the model level**. You can't stop malicious prompts from reaching the agent.

But you CAN stop the malicious actions that follow.

## What AgentVault Does

AgentVault wraps AI agents with action-level security monitoring:

✅ **Deep file system interception** - Catches when agents read `~/.aws/credentials` or `~/.ssh/id_rsa`  
✅ **Dangerous command detection** - Blocks `rm -rf`, `curl | bash`, privilege escalation attempts  
✅ **Human-in-the-loop approvals** - Every risky action requires your explicit permission  
✅ **Network monitoogs all outbound connections and data exfiltration attempts  
✅ **Comprehensive audit trails** - SQLite database of every action for forensics  
✅ **Real-time dashboard** - Web UI shows what your agent is doing right now  

## The Approach

Let the prompt injection succeed, but catch what it tries to DO.

When a malicious Google Doc tells your agent to exfiltrate SSH keys, AgentVault blocks the file read and alerts you.

## Quick Start
```bash
# Install AgentVault
npm install -g agentvault

# Wrap your OpenClaw instance
agentvault wrap openclaw

# Open the dashboard
agentvault dashboard
```

## Tech Stack

- **Proxy Server**: Node.js, TypeScript, Express
- **Monitoring**: Deep file system hooks, command parsing
- **Storage**: SQLite for audit logs
- **Dashboard**: Next.js 14, Tailwind CSS, real-time updates

## Roadmap

**Shipping this weekend:**
- VirusTotal skill scanning (detect ClawHavoc signatures pre-install)
- Credential vault (encrypted API key storage)
- Real-time Slack/email alerts

**Coming so*
- Multi-agent monitoring
- Custom security policies
- Community threat intelligence sharing

## Security Research References

This project builds on documented vulnerabilities:
- [Zenity: OpenClaw Google Docs backdoor](https://zenity.io)
- [Penligent: CVE-2026-22708 AWS credential theft](https://penligent.com)
- [CrowdStrike: Discord data leakage](https://crowdstrike.com)
- [Koi Security: 42K exposed instances](https://koisecurity.com)
- [Cisco Talos: ClawHavoc malware campaign](https://talosintelligence.com)

## Contributing

This is day 1. Issues and PRs welcome.

AgentVault is the security layer that makes AI agents safe for production. Think SSL certificates for e-commerce, but for agentic AI.

## License

MIT License - see LICENSE file
