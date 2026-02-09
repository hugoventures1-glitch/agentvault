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

export default function Dashboard() {
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/logs');
        const data = await response.json();
        setLogs(data);
      } catch (error) {
        console.error('Failed to fetch logs:', error);
      }
    };

    fetchLogs();
    const interval = setInterval(fetchLogs, 2000); // Poll every 2 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">🔒 AgentVault</h1>
          <p className="text-gray-400">Real-time AI Agent Activity Monitor</p>
        </div>

        <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
          
          {logs.length === 0 ? (
            <p className="text-gray-500">No activity logged yet...</p>
          ) : (
            <div className="space-y-3">
             {logs.map((log) => (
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
        <p className="text-xs text-gray-500 font-mono">{log.path}</p>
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