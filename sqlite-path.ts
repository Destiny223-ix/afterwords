import path from 'node:path';

export function sqlitePath(env: NodeJS.ProcessEnv = process.env): string {
  return path.resolve(env.AFTERWORDS_SQLITE_PATH || path.join(process.cwd(), 'data', 'afterwords.db'));
}

export function sqliteUploadsPath(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(path.dirname(sqlitePath(env)), 'uploads');
}
