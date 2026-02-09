'use client';

import { useEffect, useState } from 'react';

interface Log {
  id: number;
  timestamp: string;
  action_type: string;
  path: string;
  details: string;
  allowed: number;
}

interface Approval {
  id: number;
  command: string;
  timestamp: string;
}

interface Stats {
  total: number;
  blocked: number;
  fileReads: number;
  shellCommands: number;
  lastActivity: string;
}

export default function Dashboard() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    blocked: 0,
    fileReads: 0,
    shellCommands: 0,
    lastActivity: 'Never'
  });
  const [isLive, setIsLive] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchLogs = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/logs');
      const data = await response.json();
      setLogs(data);
      
      // Calculate stats
      const blocked = data.filter((log: Log) => log.details.includes('BLOCKED')).length;
      const fileReads = data.filter((log: Log) => log.action_type === 'FILE_READ').length;
      const shellCommands = data.filter((log: Log) => log.action_type === 'SHELL_COMMAND').length;
      const lastActivity = data.length > 0 ? new Date(data[0].timestamp).toLocaleString() : 'Never';
      
      setStats({
        total: data.length,
        blocked,
        fileReads,
        shellCommands,
        lastActivity
      });
      setIsLive(true);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      setIsLive(false);
    }
  };

  const fetchApprovals = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/approvals/pending');
      const data = await response.json();
      setApprovals(data);
    } catch (error) {
      console.error('Failed to fetch approvals:', error);
    }
  };

  const clearLogs = async () => {
    await fetch('http://localhost:3001/api/logs', { method: 'DELETE' });
    setLogs([]);
  };

  const handleApproval = async (id: number, approved: boolean) => {
    await fetch(`http://localhost:3001/api/approvals/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved })
    });
    fetchApprovals();
  };

  const exportLogs = () => {
    const dataStr = JSON.stringify(logs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `agentvault-logs-${Date.now()}.json`;
    link.click();
  };

  useEffect(() => {
    fetchLogs();
    fetchApprovals();
    const interval = setInterval(() => {
      fetchLogs();
      fetchApprovals();
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'c' && e.metaKey) {
        clearLogs();
      }
      if (e.key === 'e' && e.metaKey) {
        exportLogs();
      }
      if (e.key === 'Escape' && approvals.length > 0) {
        handleApproval(approvals[0].id, false);
      }
      if (e.key === 'Enter' && approvals.length > 0 && e.metaKey) {
        handleApproval(approvals[0].id, true);
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [approvals]);

  const securityScore = stats.total > 0 ? Math.max(0, 100 - (stats.blocked * 10)) : 100;

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">🔒 AgentVault</h1>
          <p className="text-gray-400">Real-time AI Agent Activity Monitor</p>
          <div className="flex items-center gap-2 mt-2">
            <div className={`h-2 w-2 rounded-full ${isLive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <span className="text-sm text-gray-400">{isLive ? 'Live' : 'Disconnected'}</span>
          </div>
          <button
            onClick={clearLogs}
            className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-sm font-medium"
          >
            Clear All Logs
          </button>
          <button
            onClick={exportLogs}
            className="mt-4 ml-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium"
          >
            Export Logs
          </button>
          <div className="text-xs text-gray-500 mt-2">
            ⌘C Clear • ⌘E Export • ESC Block • ⌘↵ Allow
          </div>
        </div>

        {approvals.length > 0 && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-gray-900 border-2 border-red-500 rounded-lg p-8 max-w-2xl">
              <h2 className="text-2xl font-bold text-red-400 mb-4">⚠️ DANGEROUS OPERATION DETECTED</h2>
              <div className="bg-gray-800 rounded p-4 mb-6">
                <div className="text-sm text-gray-400 mb-2">Command:</div>
                <div className="text-lg font-mono text-white">{approvals[0].command}</div>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => handleApproval(approvals[0].id, false)}
                  className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 rounded text-lg font-bold"
                >
                  🚫 BLOCK
                </button>
                <button 
                  onClick={() => handleApproval(approvals[0].id, true)}
                  className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 rounded text-lg font-bold"
                >
                  ✅ ALLOW
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
            <div className="text-gray-400 text-sm mb-1">Total Operations</div>
            <div className="text-3xl font-bold">{stats.total}</div>
          </div>
          
          <div className="bg-gray-900 rounded-lg border border-red-900/50 p-6">
            <div className="text-gray-400 text-sm mb-1">Blocked</div>
            <div className="text-3xl font-bold text-red-400">{stats.blocked}</div>
          </div>
          
          <div className="bg-gray-900 rounded-lg border border-blue-900/50 p-6">
            <div className="text-gray-400 text-sm mb-1">File Operations</div>
            <div className="text-3xl font-bold text-blue-400">{stats.fileReads}</div>
          </div>
          
          <div className="bg-gray-900 rounded-lg border border-purple-900/50 p-6">
            <div className="text-gray-400 text-sm mb-1">Shell Commands</div>
            <div className="text-3xl font-bold text-purple-400">{stats.shellCommands}</div>
          </div>
        </div>

        {/* Security Score */}
        <div className="bg-gradient-to-r from-green-900/20 to-blue-900/20 rounded-lg border border-green-800/50 p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Security Score</div>
              <div className="text-5xl font-bold text-green-400">{securityScore}%</div>
            </div>
            <div className="text-right">
              <div className="text-gray-400 text-sm mb-1">Last Activity</div>
              <div className="text-lg text-gray-300">{stats.lastActivity}</div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-4">
          <button 
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded text-sm font-medium ${filter === 'all' ? 'bg-blue-600' : 'bg-gray-800 hover:bg-gray-700'}`}
          >
            All ({logs.length})
          </button>
          <button 
            onClick={() => setFilter('file')}
            className={`px-4 py-2 rounded text-sm font-medium ${filter === 'file' ? 'bg-blue-600' : 'bg-gray-800 hover:bg-gray-700'}`}
          >
            Files ({stats.fileReads})
          </button>
          <button 
            onClick={() => setFilter('shell')}
            className={`px-4 py-2 rounded text-sm font-medium ${filter === 'shell' ? 'bg-purple-600' : 'bg-gray-800 hover:bg-gray-700'}`}
          >
            Shell ({stats.shellCommands})
          </button>
          <button 
            onClick={() => setFilter('blocked')}
            className={`px-4 py-2 rounded text-sm font-medium ${filter === 'blocked' ? 'bg-red-600' : 'bg-gray-800 hover:bg-gray-700'}`}
          >
            Blocked ({stats.blocked})
          </button>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
          
          {logs.length === 0 ? (
            <p className="text-gray-500">No activity logged yet...</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {logs.filter(log => {
                if (filter === 'all') return true;
                if (filter === 'file') return log.action_type === 'FILE_READ';
                if (filter === 'shell') return log.action_type === 'SHELL_COMMAND';
                if (filter === 'blocked') return log.details.includes('BLOCKED');
                return true;
              }).map((log) => (
                <div
                  key={log.id}
                  className={`rounded p-4 border ${
                    log.details.includes('BLOCKED') 
                      ? 'bg-red-900/20 border-red-700' 
                      : 'bg-gray-800 border-gray-700'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-1 text-xs rounded font-mono ${
                          log.action_type === 'SHELL_COMMAND' 
                            ? 'bg-purple-500/20 text-purple-400'
                            : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          {log.action_type}
                        </span>
                        {log.details.includes('BLOCKED') && (
                          <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded font-mono">
                            🚫 BLOCKED
                          </span>
                        )}
                        <span className="text-xs text-gray-500">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 mb-1">{log.details}</p>
                      <p className="text-xs text-gray-500 font-mono truncate">{log.path}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}