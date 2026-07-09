import { useEffect, useState, useCallback } from 'react';
import * as db from './db';
import type { Goal, Task, Milestone, FollowUp } from './db';

const NAV_ITEMS = ['Today', 'Projects', 'Ad Hoc Inbox', 'Timeline', 'Artifact Vault', 'Year Archive'];

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [segment, setSegment] = useState<'today' | 'week' | 'month'>('today');

  const [goals, setGoals] = useState<Goal[]>([]);
  const [dueTasks, setDueTasks] = useState<Task[]>([]);
  const [progressTasks, setProgressTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [staleTasks, setStaleTasks] = useState<Task[]>([]);

  const [quickText, setQuickText] = useState('');
  const [quickBucket, setQuickBucket] = useState<'due_today' | 'in_progress'>('due_today');
  const [quickGoal, setQuickGoal] = useState<string>('');
  const [addingGoal, setAddingGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');

  const refreshAll = useCallback(async () => {
    setGoals(await db.fetchGoals());
    setDueTasks(await db.fetchTasks('due_today'));
    setProgressTasks(await db.fetchTasks('in_progress'));
    setMilestones(await db.fetchMilestones());
    setFollowUps(await db.fetchFollowUps());
    setStaleTasks(await db.fetchStaleTasks());
  }, []);

  useEffect(() => {
    (async () => {
      const savedTheme = await db.getSetting('theme');
      if (savedTheme === 'dark' || savedTheme === 'light') setTheme(savedTheme);
      await refreshAll();
    })();
  }, [refreshAll]);

  const toggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    await db.setSetting('theme', next);
  };

  const handleQuickAdd = async () => {
    if (!quickText.trim()) return;
    await db.addTask(quickText.trim(), quickBucket, quickGoal ? Number(quickGoal) : null);
    setQuickText('');
    await refreshAll();
  };

  const handleToggleTask = async (t: Task) => {
    await db.toggleTask(t.id, t.done === 0);
    await refreshAll();
  };

  const handleDeleteTask = async (id: number) => {
    await db.deleteTask(id);
    await refreshAll();
  };

  const handleAddGoal = async () => {
    if (!newGoalTitle.trim()) return;
    await db.addGoal(newGoalTitle.trim());
    setNewGoalTitle('');
    setAddingGoal(false);
    await refreshAll();
  };

  const handleDrag = (m: Milestone, e: React.MouseEvent<HTMLDivElement>) => {
    const track = e.currentTarget.parentElement as HTMLElement;
    const trackRect = track.getBoundingClientRect();
    const onMove = async (ev: MouseEvent) => {
      let leftPct = ((ev.clientX - trackRect.left) / trackRect.width) * 100;
      leftPct = Math.max(0, Math.min(100 - m.width_pct, leftPct));
      setMilestones((prev) => prev.map((x) => (x.id === m.id ? { ...x, left_pct: leftPct } : x)));
    };
    const onUp = async () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const current = milestones.find((x) => x.id === m.id);
      if (current) await db.updateMilestoneLeft(m.id, current.left_pct);
      await refreshAll();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const goalTitle = (goalId: number | null) =>
    goalId ? goals.find((g) => g.id === goalId)?.title : null;

  const daysAgo = (iso: string) => {
    const diff = (Date.now() - new Date(iso.replace(' ', 'T') + 'Z').getTime()) / 86400000;
    return Math.floor(diff);
  };

  return (
    <div className="app" data-theme={theme}>
      <div className="rail">
        <div className="rail-logo">◐ Compass</div>
        {NAV_ITEMS.map((item, i) => (
          <div key={item} className={'rail-item' + (i === 0 ? ' active' : '')}>
            {i === 0 && <span className="rail-dot" />}
            {item}
          </div>
        ))}
      </div>

      <div className="main">
        <div className="hdr-row">
          <div>
            <h1 className="hdr-title">Good morning</h1>
            <div className="hdr-sub">
              {dueTasks.filter((t) => !t.done).length} due today · {progressTasks.length} in progress
            </div>
          </div>
          <div className="hdr-controls">
            <div className="segmented">
              <div
                className="segmented-indicator"
                style={{
                  transform: `translateX(${['today', 'week', 'month'].indexOf(segment) * 58}px)`,
                }}
              />
              {(['today', 'week', 'month'] as const).map((s) => (
                <button key={s} className={segment === s ? 'active' : ''} onClick={() => setSegment(s)}>
                  {s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            <div className="icon-btn">
              🔔
              {followUps.length > 0 && <span className="badge">{followUps.length}</span>}
            </div>
            <div className="icon-btn">⚙</div>
            <div className="theme-toggle" onClick={toggleTheme}>
              <div className="knob" />
            </div>
          </div>
        </div>

        <div className="quick-add">
          <input
            type="text"
            placeholder="follow up with Garrett on bureau model Friday"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
          />
          <select value={quickBucket} onChange={(e) => setQuickBucket(e.target.value as any)}>
            <option value="due_today">Due today</option>
            <option value="in_progress">In progress</option>
          </select>
          <select value={quickGoal} onChange={(e) => setQuickGoal(e.target.value)}>
            <option value="">No goal</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>{g.title}</option>
            ))}
          </select>
          <button onClick={handleQuickAdd}>+ Add task</button>
        </div>

        <div>
          <div className="section-title">2026 goals</div>
          <div className="goals-row">
            {goals.map((g) => (
              <div key={g.id} className="goal-card">
                <div className="goal-ring-pct">{g.pct}%</div>
                <div>
                  <div className="goal-title">{g.title}</div>
                  <div className="goal-sub">{g.sub}</div>
                </div>
              </div>
            ))}
            {addingGoal ? (
              <div className="goal-card">
                <input
                  autoFocus
                  type="text"
                  placeholder="Goal title"
                  value={newGoalTitle}
                  onChange={(e) => setNewGoalTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
                  style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none' }}
                />
              </div>
            ) : (
              <div className="goal-new" onClick={() => setAddingGoal(true)}>+ New goal</div>
            )}
          </div>
        </div>

        <div className="board">
          <div className="board-col">
            <div className="section-title">Due today</div>
            <div className="board-col-body">
              {dueTasks.map((t) => (
                <div className="task-row" key={t.id}>
                  <div
                    className={'task-check' + (t.done ? ' done' : '')}
                    onClick={() => handleToggleTask(t)}
                  >
                    {t.done ? '✓' : ''}
                  </div>
                  <div className={'task-name' + (t.done ? ' done' : '')}>{t.name}</div>
                  {goalTitle(t.goal_id) && <span className="goal-pill">→ {goalTitle(t.goal_id)}</span>}
                  <button className="task-del" onClick={() => handleDeleteTask(t.id)}>✕</button>
                </div>
              ))}
            </div>
          </div>

          <div className="board-col">
            <div className="section-title">In progress</div>
            <div className="board-col-body">
              {progressTasks.map((t) => (
                <div className="task-row" key={t.id}>
                  <div
                    className={'task-check' + (t.done ? ' done' : '')}
                    onClick={() => handleToggleTask(t)}
                  >
                    {t.done ? '✓' : ''}
                  </div>
                  <div className={'task-name' + (t.done ? ' done' : '')}>{t.name}</div>
                  {goalTitle(t.goal_id) && <span className="goal-pill">→ {goalTitle(t.goal_id)}</span>}
                  <button className="task-del" onClick={() => handleDeleteTask(t.id)}>✕</button>
                </div>
              ))}
            </div>
          </div>

          <div className="board-col">
            <div className="section-title">Today's priorities</div>
            <div className="board-col-body">
              {dueTasks.filter((t) => !t.done).slice(0, 5).map((t) => (
                <div className="task-row" key={t.id}>
                  <div className="task-name">{t.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="section-title">Timeline — all projects</div>
          {milestones.map((m) => (
            <div className="timeline-row" key={m.id}>
              <div className="timeline-label">{m.name}</div>
              <div className="timeline-track">
                <div
                  className={'timeline-bar ' + m.status}
                  style={{ left: `${m.left_pct}%`, width: `${m.width_pct}%` }}
                  onMouseDown={(e) => handleDrag(m, e)}
                />
              </div>
              <div className="timeline-status">
                {m.status === 'on_track' ? 'On track' : m.status === 'due_soon' ? 'Due soon' : 'At risk'}
              </div>
            </div>
          ))}
        </div>

        <div className="bottom-row">
          <div className="list-card">
            <div className="section-title">Waiting on others</div>
            {followUps.map((f) => {
              const days = daysAgo(f.created_at);
              return (
                <div key={f.id} className={'list-row' + (days >= 8 ? ' aged' : '')}>
                  <span>{f.who} — {f.what} ({days}d)</span>
                  <button onClick={async () => { await db.resolveFollowUp(f.id); await refreshAll(); }}>
                    Resolve
                  </button>
                </div>
              );
            })}
            {followUps.length === 0 && <div style={{ fontSize: 13, opacity: 0.6 }}>All caught up ✦</div>}
          </div>

          <div className="list-card">
            <div className="section-title">Stale — untouched 10+ days</div>
            {staleTasks.map((t) => (
              <div key={t.id} className="list-row">
                <span>{t.name} ({daysAgo(t.last_touched)}d)</span>
                <span style={{ display: 'flex', gap: 6 }}>
                  <button onClick={async () => { await db.touchTask(t.id); await refreshAll(); }}>
                    Still relevant
                  </button>
                  <button onClick={async () => { await db.deleteTask(t.id); await refreshAll(); }}>
                    Archive
                  </button>
                </span>
              </div>
            ))}
            {staleTasks.length === 0 && <div style={{ fontSize: 13, opacity: 0.6 }}>Nothing stale ✦</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
