import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'logs.db');
const db = new Database(dbPath);

// Create logs table
db.exec(`
  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL,
    action_type TEXT NOT NULL,
    path TEXT,
    details TEXT,
    allowed BOOLEAN DEFAULT 1
  )
`);

export function logActivity(actionType: string, filePath: string, details: string) {
  const stmt = db.prepare(`
    INSERT INTO activity_logs (timestamp, action_type, path, details)
    VALUES (?, ?, ?, ?)
  `);
  
  stmt.run(new Date().toISOString(), actionType, filePath, details);
}

export function getAllLogs() {
  const stmt = db.prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 100');
  return stmt.all();
}

export default db;