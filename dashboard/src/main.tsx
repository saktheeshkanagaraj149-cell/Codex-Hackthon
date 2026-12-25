import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

type Severity = 'critical' | 'high' | 'medium' | 'low';
type Category = 'a11y' | 'console' | 'network' | 'ui' | 'responsive';
type Entry = { id: string; title: string; severity: Severity; category: Category; jsonPath: string; markdownPath: string };
type Summary = { timestamp: string; targetUrl?: string; total: number; cases: Entry[]; notes: string[] };
type Case = Entry & { targetUrl: string; viewport: { width: number; height: number }; reproSteps: string[]; affectedElement?: string; consoleErrors: { level: string; message: string }[]; networkFailures: { url: string; status: number | null; error: string | null }[]; screenshotPath: string | null; timestamp: string };
type View = 'overview' | 'cases' | 'evidence';
const categories: { key: Category; label: string }[] = [
  { key: 'a11y', label: 'Accessibility' }, { key: 'console', label: 'Console' },
  { key: 'network', label: 'Network' }, { key: 'ui', label: 'UI' }, { key: 'responsive', label: 'Responsive' },
];
const stages = ['Understand', 'Plan', 'Design', 'Build', 'Test', 'Review', 'Deploy', 'Automate'];
const dataUrl = (path: string) => `${import.meta.env.BASE_URL}qa-data/${path}`;
async function load<T>(path: string): Promise<T> {
  const response = await fetch(dataUrl(path));
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.json() as Promise<T>;
}
async function loadText(path: string) {
  const response = await fetch(dataUrl(path));
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.text();
}
const formatDate = (date: string) => new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const categoryName = (key: Category) => categories.find(c => c.key === key)?.label ?? key;
const getView = (): View => ['cases', 'evidence'].includes(location.hash.slice(1)) ? location.hash.slice(1) as View : 'overview';

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h1M3 12h1M3 18h1"/></>,
    file: <><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v6h5M9 13h7M9 17h7"/></>,
    pulse: <path d="M2 12h5l3-8 4 16 3-8h5"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5"/></>,
    close: <path d="M6 6l12 12M18 6L6 18"/>,
    check: <path d="M5 12l4 4L19 6"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function Badge({ severity }: { severity: Severity }) { return <span className={`badge badge-${severity}`}><i/>{severity}</span>; }

function CaseTable({ entries, open }: { entries: Entry[]; open: (entry: Entry) => void }) {
  return <div className="table-wrap"><table><thead><tr><th>Case</th><th>Category</th><th>Severity</th><th aria-label="Open case"/></tr></thead>
    <tbody>{entries.map(e => <tr key={e.id}>
      <td><button className="case-link" onClick={() => open(e)}>{e.title}<small>{e.id}</small></button></td>
      <td>{categoryName(e.category)}</td><td><Badge severity={e.severity}/></td>
      <td><button className="icon-button" aria-label={`Open ${e.id}`} onClick={() => open(e)}><Icon name="arrow" size={18}/></button></td>
    </tr>)}</tbody></table>{!entries.length && <p className="empty">No cases match these filters.</p>}</div>;
}
function Overview({ summary, open, navigate }: { summary: Summary; open: (e: Entry) => void; navigate: (v: View) => void }) {
  const counts = categories.map(c => ({ ...c, count: summary.cases.filter(e => e.category === c.key).length }));
  const [first, setFirst] = useState<Case | null>(null);
  useEffect(() => { if (!summary.targetUrl && summary.cases[0]) load<Case>(summary.cases[0].jsonPath).then(setFirst).catch(() => setFirst(null)); }, [summary]);
  const targetUrl = summary.targetUrl || (first ? first.targetUrl : 'No target recorded');
  return <>
    <div className="hero"><div className="eyebrow"><span className="dot"/> QA WORKSPACE</div><h1>Quality overview</h1><p>Review the latest automated findings and explore their evidence.</p></div>
    <div className="kpis">
      <div className="panel kpi"><span className="kpi-label">Total cases</span><strong>{summary.total}</strong><span className="muted">Validated case files</span></div>
      <div className="panel kpi"><span className="kpi-label">Active categories</span><strong>{counts.filter(c => c.count).length}<small> / 5</small></strong><span className="muted">Categories with findings</span></div>
      <div className="panel kpi"><span className="kpi-label"><Icon name="clock" size={16}/> Last run</span><strong className="date-value">{formatDate(summary.timestamp)}</strong><span className="muted">Latest generated summary</span></div>
    </div>
    <section className="panel section"><div className="section-heading"><div><div className="eyebrow">RUN BREAKDOWN</div><h2>Findings by category</h2></div></div>
      <div className="breakdown">{counts.map(c => <div className="bar-row" key={c.key}><span>{c.label}</span><div className="track"><i style={{ width: `${summary.total ? c.count / summary.total * 100 : 0}%` }}/></div><b>{c.count}</b></div>)}</div>
      <div className="target"><span className="muted">Target</span><a href={targetUrl.startsWith('http') ? targetUrl : undefined} target="_blank" rel="noreferrer">{targetUrl}</a></div>
    </section>
    <section className="panel section"><div className="section-heading"><div><div className="eyebrow">CASE FILES</div><h2>Latest cases</h2></div><button className="secondary" onClick={() => navigate('cases')}>Open explorer <Icon name="arrow" size={16}/></button></div>
      <CaseTable entries={summary.cases.slice(0, 5)} open={open}/>
    </section>
  </>;
}
function Explorer({ summary, open }: { summary: Summary; open: (e: Entry) => void }) {
  const [severity, setSeverity] = useState('all');
  const [category, setCategory] = useState('all');
  const entries = summary.cases.filter(e => (severity === 'all' || e.severity === severity) && (category === 'all' || e.category === category));
  return <><div className="hero"><div className="eyebrow"><span className="dot"/> QA WORKSPACE</div><h1>Case explorer</h1><p>Filter findings and inspect the steps and evidence for each case.</p></div>
    <section className="panel section"><div className="filters"><label>Severity<select value={severity} onChange={e => setSeverity(e.target.value)}><option value="all">All severities</option>{['critical','high','medium','low'].map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
      <span className="muted">{entries.length} cases</span></div><CaseTable entries={entries} open={open}/></section></>;
}
function CaseDetail({ entry, close }: { entry: Entry; close: () => void }) {
  const [item, setItem] = useState<Case | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const affectedCount = item?.reproSteps.join(' ').match(/\((\d+) affected elements\)/)?.[1];
  useEffect(() => {
    let active = true;
    Promise.all([load<Case>(entry.jsonPath), loadText(entry.markdownPath)]).then(([c, md]) => { if (active) { setItem(c); setMarkdown(md); } }).catch(e => { if (active) setError(e.message); });
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => { active = false; window.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [entry, close]);
  async function copy() {
    try { await navigator.clipboard.writeText(markdown); setCopied(true); } catch { setError('Copy is unavailable. Use Download Markdown instead.'); }
  }
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><div className="dialog" role="dialog" aria-modal="true" aria-labelledby="case-title">
    <div className="dialog-head"><div><div className="eyebrow">CASE DETAILS</div><h2 id="case-title">{entry.title}</h2><div className="detail-id">{entry.id}</div></div><button ref={closeRef} className="icon-button" onClick={close} aria-label="Close case details"><Icon name="close"/></button></div>
    {error && <p role="alert" className="error">{error}</p>}
    {item && <><div className="detail-tags"><Badge severity={item.severity}/><span className="tag">{categoryName(item.category)}</span></div>
      <div className="detail-grid"><div><span className="muted">Viewport</span><b>{item.viewport.width} × {item.viewport.height}</b></div><div><span className="muted">Affected element</span><b>{item.affectedElement || (affectedCount ? `${affectedCount} elements · type not recorded` : 'Not recorded in this run')}</b></div></div>
      <div className="detail-block"><h3>Target</h3><a href={item.targetUrl} target="_blank" rel="noreferrer">{item.targetUrl}</a></div>
      <div className="detail-block"><h3>Reproduction steps</h3><ol>{item.reproSteps.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
      {item.screenshotPath && <div className="detail-block"><h3>Screenshot</h3><img className="preview" src={dataUrl(item.screenshotPath)} alt="Layout screenshot with page text and images hidden"/><p className="muted">Page text and images are hidden in saved screenshots.</p></div>}
      <div className="actions"><button className="primary" onClick={copy}>{copied ? 'Copied' : 'Copy Markdown'}</button><a className="secondary" href={dataUrl(entry.markdownPath)} download={`${entry.id}.md`}>Download Markdown</a></div>
    </>}
  </div></div>;
}
function Evidence() {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { loadText('CODEX_EVIDENCE_PACK.md').then(setText).catch(e => setError(e.message)); }, []);
  const rows = useMemo(() => {
    const lines = text.split('\n');
    const start = lines.findIndex(l => l.startsWith('| Lifecycle Stage'));
    if (start < 0) return [];
    const result: string[][] = [];
    for (const line of lines.slice(start + 2)) {
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map(c => c.trim().replaceAll('`', ''));
      if (cells.length === 6) result.push(cells);
    }
    return result;
  }, [text]);
  return <><div className="hero"><div className="eyebrow"><span className="dot"/> PROJECT HISTORY</div><h1>Codex Evidence Pack</h1><p>Trace lifecycle milestones, model choices, and Git commits.</p></div>
    {error && <p role="alert" className="error">{error}</p>}
    <section className="panel section"><div className="eyebrow">LIFECYCLE</div><h2>Eight stages</h2><div className="stages">{stages.map((s, i) => {
      const complete = rows.some(r => r[0].toLowerCase() === s.toLowerCase());
      return <div className={`stage ${complete ? 'complete' : ''}`} key={s}><span className="stage-number">{complete ? <Icon name="check" size={16}/> : String(i + 1).padStart(2, '0')}</span><b>{s}</b><small>{complete ? 'Recorded' : 'Upcoming'}</small></div>;
    })}</div></section>
    <section className="panel section"><div className="eyebrow">MILESTONE LOG</div><h2>Model and commit history</h2><div className="evidence-list">{rows.map((r, i) => <article className="evidence-row" key={i}><div><span className="tag">{r[0]}</span><h3>{r[1]}</h3><p>{r[4]}</p></div><div className="evidence-meta"><span>{r[2]} · {r[3]}</span><code>{r[5]}</code></div></article>)}</div></section></>;
}
function App() {
  const [view, setView] = useState<View>(getView);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Entry | null>(null);
  useEffect(() => { load<Summary>('summary.json').then(setSummary).catch(e => setError(e.message)); const change = () => setView(getView()); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  const navigate = (v: View) => { location.hash = v; setView(v); };
  const close = React.useCallback(() => setSelected(null), []);
  const nav: { key: View; label: string; icon: string }[] = [{ key: 'overview', label: 'Overview', icon: 'grid' }, { key: 'cases', label: 'Case explorer', icon: 'list' }, { key: 'evidence', label: 'Evidence pack', icon: 'file' }];
  return <div className="shell"><aside className="sidebar"><div className="brand"><span className="brand-icon"><Icon name="pulse" size={25}/></span><div><b>Codex QA</b><small>Workspace</small></div></div>
    <div className="nav-label">WORKSPACE</div><nav aria-label="Workspace">{nav.map(n => <button key={n.key} className={view === n.key ? 'nav-active' : ''} aria-current={view === n.key ? 'page' : undefined} onClick={() => navigate(n.key)}><Icon name={n.icon}/>{n.label}</button>)}</nav>
    <div className="sidebar-foot"><span className="dot"/> Static report workspace</div></aside>
    <main><div className="topbar"><span>Workspace <span className="slash">/</span> {nav.find(n => n.key === view)?.label}</span><span className="run-badge inline-flex items-center gap-2"><i/> Report viewer</span></div>
      <div className="content">{error ? <p role="alert" className="error">{error}</p> : !summary ? <p className="muted">Loading report…</p> : view === 'overview' ? <Overview summary={summary} open={setSelected} navigate={navigate}/> : view === 'cases' ? <Explorer summary={summary} open={setSelected}/> : <Evidence/>}</div>
    </main>{selected && <CaseDetail key={selected.id} entry={selected} close={close}/>}</div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
