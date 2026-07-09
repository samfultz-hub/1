import Database from '@tauri-apps/plugin-sql';

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (!dbInstance) {
    dbInstance = await Database.load('sqlite:compass.db');
  }
  return dbInstance;
}

export type Goal = { id: number; title: string; sub: string | null; pct: number };
export type Task = {
  id: number;
  name: string;
  meta: string | null;
  goal_id: number | null;
  bucket: 'due_today' | 'in_progress';
  done: number;
  created_at: string;
  last_touched: string;
};
export type Milestone = {
  id: number;
  name: string;
  left_pct: number;
  width_pct: number;
  status: 'on_track' | 'due_soon' | 'at_risk';
  color_key: string | null;
};
export type FollowUp = { id: number; who: string; what: string; created_at: string };

export async function fetchGoals(): Promise<Goal[]> {
  const db = await getDb();
  return db.select<Goal[]>('SELECT * FROM goals ORDER BY id');
}

export async function addGoal(title: string): Promise<void> {
  const db = await getDb();
  await db.execute('INSERT INTO goals (title, sub, pct) VALUES (?, ?, 0)', [title, '']);
}

export async function fetchTasks(bucket: 'due_today' | 'in_progress'): Promise<Task[]> {
  const db = await getDb();
  return db.select<Task[]>(
    'SELECT * FROM tasks WHERE bucket = ? ORDER BY done, id DESC',
    [bucket]
  );
}

export async function addTask(
  name: string,
  bucket: 'due_today' | 'in_progress',
  goalId: number | null
): Promise<void> {
  const db = await getDb();
  await db.execute(
    'INSERT INTO tasks (name, meta, goal_id, bucket, done) VALUES (?, ?, ?, ?, 0)',
    [name, 'Ad hoc — added just now', goalId, bucket]
  );
}

export async function toggleTask(id: number, done: boolean): Promise<void> {
  const db = await getDb();
  await db.execute('UPDATE tasks SET done = ?, last_touched = datetime(\'now\') WHERE id = ?', [
    done ? 1 : 0,
    id,
  ]);
}

export async function deleteTask(id: number): Promise<void> {
  const db = await getDb();
  await db.execute('DELETE FROM tasks WHERE id = ?', [id]);
}

export async function fetchMilestones(): Promise<Milestone[]> {
  const db = await getDb();
  return db.select<Milestone[]>('SELECT * FROM milestones ORDER BY id');
}

export async function updateMilestoneLeft(id: number, leftPct: number): Promise<void> {
  const db = await getDb();
  await db.execute('UPDATE milestones SET left_pct = ? WHERE id = ?', [leftPct, id]);
}

export async function fetchFollowUps(): Promise<FollowUp[]> {
  const db = await getDb();
  return db.select<FollowUp[]>('SELECT * FROM follow_ups ORDER BY created_at');
}

export async function resolveFollowUp(id: number): Promise<void> {
  const db = await getDb();
  await db.execute('DELETE FROM follow_ups WHERE id = ?', [id]);
}

// Stale = in_progress tasks not touched in 10+ days
export async function fetchStaleTasks(): Promise<Task[]> {
  const db = await getDb();
  return db.select<Task[]>(
    `SELECT * FROM tasks WHERE bucket = 'in_progress' AND done = 0
     AND julianday('now') - julianday(last_touched) >= 10 ORDER BY last_touched`
  );
}

export async function touchTask(id: number): Promise<void> {
  const db = await getDb();
  await db.execute('UPDATE tasks SET last_touched = datetime(\'now\') WHERE id = ?', [id]);
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const rows = await db.select<{ value: string }[]>('SELECT value FROM settings WHERE key = ?', [
    key,
  ]);
  return rows.length ? rows[0].value : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.execute('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
    key,
    value,
  ]);
}
