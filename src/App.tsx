import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import './App.css';

type Filter = 'all' | 'active' | 'completed';
type IconName = 'logo' | 'grid' | 'circle' | 'check' | 'plus' | 'search' | 'edit' | 'trash' | 'sun' | 'moon' | 'arrow' | 'close' | 'spark' | 'calendar';
const paths: Record<IconName, ReactNode> = {
  logo: <><path d="M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8M5.6 18.4l2.8-2.8m7.2-7.2 2.8-2.8"/><circle cx="12" cy="12" r="2"/></>,
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></>,
  circle: <circle cx="12" cy="12" r="8.5"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4.5 4.5"/></>,
  edit: <><path d="M13.7 5.3 18.7 10.3M4 20l4.6-1 11-11-4.6-4.6-11 11L4 20z"/><path d="M12 20h8"/></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
  moon: <path d="M20.6 14.9A8.8 8.8 0 0 1 9.1 3.4 9 9 0 1 0 20.6 14.9Z"/>,
  arrow: <path d="M17 7H4m0 0 5-5M4 7l5 5m8-5a4 4 0 0 1 0 8H7"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  spark: <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3z"/>,
  calendar: <><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/></>,
};
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function readItems(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? [...new Set(value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))] : [];
  } catch { return []; }
}
function persist(key: string, value: string[]) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Keep working in memory. */ }
}
const sampleTasks = ['Review this week’s priorities','Sketch a new dashboard layout','Reply to the project team','Take a twenty-minute walk','Organize notes and bookmarks','Plan tomorrow’s first task'];

function App() {
  const [tasks, setTasks] = useState<string[]>(() => readItems('todoArr'));
  const [completed, setCompleted] = useState<string[]>(() => {const initial=readItems('todoArr');return readItems('completedTodos').filter(item => initial.includes(item));});
  const [newTodo, setNewTodo] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [deleted, setDeleted] = useState<{ task: string; index: number; wasCompleted: boolean } | null>(null);
  const [dark, setDark] = useState(() => {try { return localStorage.getItem('daymark-theme') === 'dark'; } catch { return false; }});
  const composer = useRef<HTMLInputElement>(null);
  const today = new Date();
  const dateLabel = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const completedCount = tasks.filter(task => completed.includes(task)).length;
  const activeCount = tasks.length - completedCount;
  const progress = tasks.length ? Math.round(completedCount * 100 / tasks.length) : 0;
  const filters: {id: Filter; label: string; icon: IconName; count: number}[] = [
    { id: 'all', label: 'All tasks', icon: 'grid', count: tasks.length },
    { id: 'active', label: 'In progress', icon: 'circle', count: activeCount },
    { id: 'completed', label: 'Completed', icon: 'check', count: completedCount },
  ];
  const visible = tasks.filter(task => {
    const done = completed.includes(task);
    return (filter === 'all' || (filter === 'completed' ? done : !done)) && task.toLowerCase().includes(search.trim().toLowerCase());
  });

  useEffect(() => persist('todoArr', tasks), [tasks]);
  useEffect(() => persist('completedTodos', completed), [completed]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('daymark-theme', dark ? 'dark' : 'light'); } catch { /* Optional preference */ }
  }, [dark]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.key === '/' && !(target instanceof HTMLElement && (['INPUT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable))) {
        event.preventDefault(); composer.current?.focus();
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  function finishEditing() {setEditing(null);setNewTodo('');setError('');}
  function submitTask(event: FormEvent) {
    event.preventDefault();
    const trimmed = newTodo.trim();
    if (!trimmed) { setError('Enter a task to continue.'); return; }
    const name = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    if (tasks.some(task => task !== editing && task.toLowerCase() === name.toLowerCase())) {setError('This task is already in your list.'); return;}
    if (editing !== null) {
      setTasks(previous => previous.map(task => task === editing ? name : task));
      setCompleted(previous => previous.map(task => task === editing ? name : task));
      setMessage('Task updated.');
    } else {
      setTasks(previous => [...previous, name]);setMessage('Task added.');
      if (filter === 'completed') setFilter('all');
      setSearch('');
    }
    finishEditing();composer.current?.focus();
  }
  function toggleTask(task: string) {
    const done = completed.includes(task);
    setCompleted(previous => done ? previous.filter(item => item !== task) : [...previous, task]);
    if (!done && editing === task) finishEditing();
    setMessage(done ? 'Task reopened.' : 'Task completed!');
  }
  function beginEdit(task: string) {setEditing(task);setNewTodo(task);setError('');composer.current?.focus();}
  function removeTask(task: string) {
    setDeleted({task, index: tasks.indexOf(task), wasCompleted: completed.includes(task)});
    setTasks(previous => previous.filter(item => item !== task));
    setCompleted(previous => previous.filter(item => item !== task));
    if (editing === task) finishEditing();
    setMessage('Task deleted.');
  }
  function undoDelete() {
    if (!deleted) return;
    if (tasks.includes(deleted.task)) {setMessage('This task is already in your list.');setDeleted(null);return;}
    setTasks(previous => {const copy=[...previous];copy.splice(deleted.index,0,deleted.task);return copy;});
    if (deleted.wasCompleted) setCompleted(previous => [...previous, deleted.task]);
    setDeleted(null);setMessage('Task restored.');
  }
  function addSampleTasks() {
    if (tasks.length !== 0) return;
    setTasks(sampleTasks);setCompleted([sampleTasks[0],sampleTasks[2]]);setFilter('all');setSearch('');setMessage('Example tasks added to your local list.');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Task views">
        <a className="brand" href="#workspace" aria-label="Daymark home"><span className="brand-mark"><Icon name="logo" size={22}/></span><span>daymark<span className="brand-period">.</span><small>PERSONAL WORKSPACE</small></span></a>
        <div className="sidebar-content"><div className="sidebar-heading">WORKSPACE</div><nav className="nav-list" aria-label="Filter tasks">
          {filters.map(view => <button key={view.id} className={'nav-item ' + (filter === view.id ? 'selected' : '')} aria-pressed={filter === view.id} onClick={() => setFilter(view.id)}><Icon name={view.icon}/><span>{view.label}</span><span className="nav-count">{view.count}</span></button>)}
        </nav><div className="sidebar-note"><span className="note-icon"><Icon name="spark" size={18}/></span><p>Small steps.<br/>Meaningful days.</p><span>Make space for the work that matters.</span></div></div>
        <div className="sidebar-bottom"><button aria-label={dark ? 'Enable light theme' : 'Enable dark theme'} className="theme-button" onClick={() => setDark(previous => !previous)}><Icon name={dark ? 'sun' : 'moon'} size={19}/><span>{dark ? 'Light mode' : 'Dark mode'}</span></button><small><span className="status-dot"/> PRIVATELY STORED ON THIS DEVICE</small></div>
      </aside>
      <main className="workspace" id="workspace">
        <header className="topline"><span>MY WORKSPACE <span className="breadcrumb">/</span> TASKS</span><span className="date"><Icon name="calendar" size={17}/>{dateLabel}</span></header>
        <div className="content">
          <section className="intro" aria-label="Overview"><div className="intro-copy"><div className="eyebrow"><span className="eyebrow-mark"/> YOUR DAY, YOUR PACE</div><h1>A little more <em>focus.</em></h1><p>One task at a time. Keep the important things in view and make steady progress on your own terms.</p></div><div className="intro-seal" aria-hidden="true"><div className="seal-orbit"></div><div className="seal-orbit second"></div><Icon name="logo" size={64}/><small>THE ART OF DOING</small></div></section>
          <section className="stats" aria-label="Task statistics">
            <div className="stat-card"><span className="stat-icon total"><Icon name="grid"/></span><span className="stat-label">Total tasks</span><strong>{tasks.length}</strong><span className="stat-caption">In your workspace</span></div>
            <div className="stat-card"><span className="stat-icon active"><Icon name="circle"/></span><span className="stat-label">In progress</span><strong>{activeCount}</strong><span className="stat-caption">Ready to tackle</span></div>
            <div className="stat-card progress-card"><span className="stat-icon finished"><Icon name="check"/></span><span className="stat-label">Completed</span><strong>{completedCount}<span className="progress-percent"> · {progress}%</span></strong><div className="progress-track" role="progressbar" aria-label="Tasks completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div style={{width: progress + '%'}}/></div></div>
          </section>
          <section className="task-panel" aria-labelledby="tasks-title">
            <div className="panel-header"><div><p className="eyebrow panel-kicker">YOUR LIST</p><h2 id="tasks-title">{filters.find(view => view.id === filter)?.label}</h2></div><label className="search-box"><Icon name="search" size={18}/><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Find a task" aria-label="Find a task"/></label></div>
            <form onSubmit={submitTask} className="composer" aria-label={editing === null ? 'Add a task' : 'Edit a task'}>
              <label className="visually-hidden" htmlFor="newTodo">{editing === null ? 'New task' : 'Edit task'}</label>
              <div className="composer-inner"><span className="composer-icon"><Icon name={editing === null ? 'plus' : 'edit'}/></span><input ref={composer} type="text" name="newTodo" id="newTodo" autoComplete="off" maxLength={240} value={newTodo} placeholder={editing === null ? 'Type a task' : 'Edit your task'} aria-invalid={!!error} aria-describedby={error ? 'task-error' : undefined} onChange={event => {setNewTodo(event.target.value);setError('');}} onKeyDown={event => {if(event.key === 'Escape') finishEditing();}}/>{editing !== null && <button type="button" className="cancel-button" onClick={finishEditing}>Cancel</button>}<button type="submit" className="primary-button"><Icon name={editing === null ? 'plus' : 'check'} size={17}/>{editing === null ? 'Add Todo' : 'Send edit'}</button></div>
              {error && <p className="error-text" id="task-error" role="alert">{error}</p>}
            </form>
            <div className="list-caption"><span>{visible.length} {visible.length === 1 ? 'task' : 'tasks'}</span><span>{filter === 'all' ? 'CHECK OFF AS YOU GO' : 'FILTERED VIEW'}</span></div>
            {visible.length ? <ul className="task-list">{visible.map((task,index) => {
              const done=completed.includes(task);return <li className={'task-row ' + (done ? 'is-done ' : '') + (editing===task ? 'is-editing' : '')} key={task}>
                <label className="task-label"><input type="checkbox" checked={done} onChange={() => toggleTask(task)}/><span className="box"><Icon name="check" size={15}/></span><span className={done ? 'completed' : ''}>{task}</span></label>
                <span className="task-status">{done ? 'Done' : String(index+1).padStart(2,'0')}</span>
                <button type="button" className="icon-button" title="Edit task" aria-label={'Edit ' + task} disabled={done} onClick={() => beginEdit(task)}><Icon name="edit" size={18}/></button>
                <button type="button" className="icon-button delete" title="Delete task" aria-label={'Delete ' + task} onClick={() => removeTask(task)}><Icon name="trash" size={18}/></button>
              </li>;
            })}</ul> : <div className="empty-state"><span className="empty-icon"><Icon name={search ? 'search' : filter==='completed' ? 'check' : 'spark'} size={28}/></span><h3>{search ? 'No matching tasks' : filter==='completed' ? 'Nothing completed yet' : filter==='active' && tasks.length ? 'All caught up!' : 'A fresh start.'}</h3><p>{search ? 'Try another search or clear your filter.' : filter==='completed' ? 'Check off a task and it will appear here.' : filter==='active' && tasks.length ? 'Enjoy a moment of calm, or add a new task.' : 'Add your first task above and make space for what matters today.'}</p>{search ? <button className="text-button" onClick={() => setSearch('')}>Clear search</button> : tasks.length===0 ? <button className="text-button" onClick={addSampleTasks}><Icon name="spark" size={15}/> Try example tasks</button> : filter!=='all' ? <button className="text-button" onClick={() => setFilter('all')}>See all tasks</button> : null}</div>}
            <div className="panel-footer"><span><kbd>/</kbd> Quick add <span className="footer-divider">·</span> <kbd>Enter</kbd> Save task</span><span className="safe-note"><span className="status-dot"/> Saved locally</span></div>
          </section>
          <footer className="workspace-footer"><span>DAYMARK © {today.getFullYear()}</span><span className="developer-credit">Developed by <a href="https://henriksantos.github.io/" target="_blank" rel="noopener noreferrer">Henrik Santos</a></span></footer>
        </div>
      </main>
      <div className="toast-region" aria-live="polite" aria-atomic="true">{message && <div className="toast"><Icon name="check" size={16}/><span>{message}</span>{deleted && message==='Task deleted.' && <button onClick={undoDelete}><Icon name="arrow" size={15}/> Undo</button>}<button className="toast-dismiss" aria-label="Dismiss notification" onClick={() => setMessage('')}><Icon name="close" size={16}/></button></div>}</div>
    </div>
  );
}
export default App;
