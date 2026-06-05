import { useState, useEffect, useMemo } from "react";

/* ── Storage helpers ── */
const STORE_KEY = "therapist-cms-data";
const defaultData = { clients: [], nextId: 1 };

async function loadData() {
  try {
    const stored = localStorage.getItem(STORE_KEY);
    return stored ? JSON.parse(stored) : defaultData;
  } catch { return defaultData; }
}
async function saveData(d) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch {}
}

/* ── Helpers ── */
const fmtDate = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";
const fmtTime = (t) => { if (!t) return ""; const [h, m] = t.split(":"); const hr = parseInt(h); return `${hr > 12 ? hr - 12 : hr || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`; };
const today = () => new Date().toISOString().split("T")[0];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ── Icons (inline SVG) ── */
const Icon = ({ d, size = 18, color = "currentColor", ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>{typeof d === "string" ? <path d={d} /> : d}</svg>
);
const Icons = {
  users: <Icon d={<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>} />,
  plus: <Icon d="M12 5v14M5 12h14" />,
  back: <Icon d="M19 12H5M12 19l-7-7 7-7" />,
  calendar: <Icon d={<><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>} />,
  note: <Icon d={<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>} />,
  target: <Icon d={<><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>} />,
  search: <Icon d={<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>} />,
  clock: <Icon d={<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>} />,
  trash: <Icon d={<><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></>} />,
  check: <Icon d="M20 6L9 17l-5-5" />,
  home: <Icon d={<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></>} />,
};

/* ── Status colors ── */
const STATUS_COLORS = {
  active: { bg: "#e8f0e9", text: "#4a7c50" },
  inactive: { bg: "#f0ebe4", text: "#9c8b75" },
  onhold: { bg: "#fceee4", text: "#b8845a" },
};

/* ── Main App ── */
export default function TherapistCMS() {
  const [data, setData] = useState(defaultData);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("dashboard"); // dashboard | clients | detail | newClient
  const [selectedId, setSelectedId] = useState(null);
  const [detailTab, setDetailTab] = useState("notes");
  const [search, setSearch] = useState("");

  // Load
  useEffect(() => { loadData().then(d => { setData(d); setReady(true); }); }, []);
  // Save
  useEffect(() => { if (ready) saveData(data); }, [data, ready]);

  const update = (fn) => setData(prev => { const next = { ...prev, clients: [...prev.clients] }; fn(next); return next; });
  const client = selectedId ? data.clients.find(c => c.id === selectedId) : null;
  const updateClient = (fn) => update(d => { const c = d.clients.find(x => x.id === selectedId); if (c) fn(c); });

  // Stats
  const activeClients = data.clients.filter(c => c.status === "active").length;
  const allAppts = data.clients.flatMap(c => (c.appointments || []).map(a => ({ ...a, clientName: c.name, clientId: c.id })));
  const upcoming = allAppts.filter(a => a.date >= today()).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const totalSessions = data.clients.reduce((s, c) => s + (c.notes || []).length, 0);

  const filtered = data.clients.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  /* ── New Client Form ── */
  const [newClient, setNewClient] = useState({ name: "", email: "", phone: "", status: "active", startDate: today() });
  const saveNewClient = () => {
    if (!newClient.name.trim()) return;
    update(d => {
      d.clients.push({ ...newClient, id: d.nextId, notes: [], appointments: [], goals: [] });
      d.nextId++;
    });
    setNewClient({ name: "", email: "", phone: "", status: "active", startDate: today() });
    setView("clients");
  };

  /* ── Note form ── */
  const [noteForm, setNoteForm] = useState({ date: today(), content: "", mood: "" });
  const addNote = () => {
    if (!noteForm.content.trim()) return;
    updateClient(c => { c.notes = [{ id: uid(), ...noteForm }, ...(c.notes || [])]; });
    setNoteForm({ date: today(), content: "", mood: "" });
  };

  /* ── Appointment form ── */
  const [apptForm, setApptForm] = useState({ date: "", time: "10:00", duration: "50", type: "Individual", note: "" });
  const addAppt = () => {
    if (!apptForm.date) return;
    updateClient(c => { c.appointments = [{ id: uid(), ...apptForm }, ...(c.appointments || [])]; });
    setApptForm({ date: "", time: "10:00", duration: "50", type: "Individual", note: "" });
  };

  /* ── Goal form ── */
  const [goalForm, setGoalForm] = useState({ title: "", target: "", progress: 0 });
  const addGoal = () => {
    if (!goalForm.title.trim()) return;
    updateClient(c => { c.goals = [{ id: uid(), ...goalForm, status: "in-progress" }, ...(c.goals || [])]; });
    setGoalForm({ title: "", target: "", progress: 0 });
  };
  const updateGoalProgress = (goalId, progress) => {
    updateClient(c => { const g = (c.goals || []).find(x => x.id === goalId); if (g) { g.progress = progress; if (progress >= 100) g.status = "achieved"; } });
  };
  const toggleGoalStatus = (goalId) => {
    updateClient(c => { const g = (c.goals || []).find(x => x.id === goalId); if (g) g.status = g.status === "achieved" ? "in-progress" : "achieved"; });
  };

  const deleteItem = (listKey, itemId) => {
    updateClient(c => { c[listKey] = (c[listKey] || []).filter(x => x.id !== itemId); });
  };

  const openClient = (id) => { setSelectedId(id); setDetailTab("notes"); setView("detail"); };

  if (!ready) return <div style={S.loading}><div style={S.spinner} /><span style={{ color: "#8b7e6f" }}>Loading...</span></div>;

  return (
    <div style={S.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Nunito+Sans:wght@300;400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        input:focus, textarea:focus, select:focus { border-color: #a3b8a5 !important; outline: none; box-shadow: 0 0 0 3px rgba(107,143,113,0.1); }
        textarea { resize: vertical; }
        ::placeholder { color: #c4b9ab; }
        input[type="range"] { -webkit-appearance: none; height: 6px; background: #e8e2db; border-radius: 3px; outline: none; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; background: #6b8f71; border-radius: 50%; cursor: pointer; border: 2px solid #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.15); }
      `}</style>

      {/* ── Sidebar / Nav ── */}
      <div style={S.sidebar}>
        <div style={S.brand}>
          <div style={S.brandIcon}>🌿</div>
          <div>
            <div style={S.brandName}>Canopy</div>
            <div style={S.brandSub}>Client Manager</div>
          </div>
        </div>
        <nav style={S.nav}>
          {[
            { key: "dashboard", label: "Dashboard", icon: Icons.home },
            { key: "clients", label: "Clients", icon: Icons.users },
          ].map(item => (
            <button
              key={item.key}
              onClick={() => { setView(item.key); setSelectedId(null); }}
              style={{ ...S.navBtn, ...(view === item.key || (item.key === "clients" && (view === "detail" || view === "newClient")) ? S.navActive : {}) }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div style={S.sidebarFooter}>
          <div style={{ fontSize: 11, color: "#b5a997" }}>All data stored locally</div>
        </div>
      </div>

      {/* ── Main content ── */}
      <div style={S.main}>

        {/* DASHBOARD */}
        {view === "dashboard" && (
          <div style={S.page}>
            <h1 style={S.pageTitle}>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}</h1>
            <p style={S.pageSubtitle}>Here's your practice overview</p>

            <div style={S.statsGrid}>
              {[
                { label: "Active Clients", value: activeClients, accent: "#6b8f71" },
                { label: "Total Sessions", value: totalSessions, accent: "#c9a87c" },
                { label: "Upcoming Appts", value: upcoming.length, accent: "#8fa4b8" },
              ].map((s, i) => (
                <div key={i} style={S.statCard}>
                  <div style={{ ...S.statDot, background: s.accent }} />
                  <div style={S.statValue}>{s.value}</div>
                  <div style={S.statLabel}>{s.label}</div>
                </div>
              ))}
            </div>

            <h2 style={S.sectionHeading}>Upcoming Appointments</h2>
            {upcoming.length === 0 && <p style={S.emptyText}>No upcoming appointments scheduled</p>}
            <div style={S.apptList}>
              {upcoming.slice(0, 5).map(a => (
                <div key={a.id} style={S.apptCard} onClick={() => openClient(a.clientId)}>
                  <div style={S.apptDate}>
                    <div style={S.apptDay}>{new Date(a.date + "T00:00:00").getDate()}</div>
                    <div style={S.apptMonth}>{new Date(a.date + "T00:00:00").toLocaleDateString("en", { month: "short" })}</div>
                  </div>
                  <div style={S.apptInfo}>
                    <div style={S.apptName}>{a.clientName}</div>
                    <div style={S.apptMeta}>{fmtTime(a.time)} · {a.duration} min · {a.type}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CLIENTS LIST */}
        {view === "clients" && (
          <div style={S.page}>
            <div style={S.pageHeader}>
              <div>
                <h1 style={S.pageTitle}>Clients</h1>
                <p style={S.pageSubtitle}>{data.clients.length} total</p>
              </div>
              <button style={S.primaryBtn} onClick={() => setView("newClient")}>{Icons.plus}<span>New Client</span></button>
            </div>

            <div style={S.searchWrap}>
              <div style={S.searchIconWrap}>{Icons.search}</div>
              <input placeholder="Search clients..." value={search} onChange={e => setSearch(e.target.value)} style={S.searchInput} />
            </div>

            {filtered.length === 0 && <p style={S.emptyText}>No clients found</p>}
            <div style={S.clientList}>
              {filtered.map(c => {
                const nextAppt = (c.appointments || []).filter(a => a.date >= today()).sort((a, b) => a.date.localeCompare(b.date))[0];
                const sc = STATUS_COLORS[c.status] || STATUS_COLORS.active;
                return (
                  <div key={c.id} style={S.clientCard} onClick={() => openClient(c.id)}>
                    <div style={{ ...S.avatar, background: `hsl(${c.id * 47 % 360}, 30%, 80%)` }}>
                      {c.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div style={S.clientInfo}>
                      <div style={S.clientName}>{c.name}</div>
                      <div style={S.clientMeta}>
                        {nextAppt ? `Next: ${fmtDate(nextAppt.date)}` : "No upcoming appts"}
                      </div>
                    </div>
                    <div style={{ ...S.statusPill, background: sc.bg, color: sc.text }}>{c.status}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* NEW CLIENT */}
        {view === "newClient" && (
          <div style={S.page}>
            <button style={S.backBtn} onClick={() => setView("clients")}>{Icons.back}<span>Back</span></button>
            <h1 style={S.pageTitle}>New Client</h1>
            <div style={S.formCard}>
              <div style={S.formGrid}>
                <label style={S.fieldLabel}>Full Name *
                  <input style={S.input} value={newClient.name} onChange={e => setNewClient(p => ({ ...p, name: e.target.value }))} placeholder="Jane Doe" />
                </label>
                <label style={S.fieldLabel}>Email
                  <input style={S.input} type="email" value={newClient.email} onChange={e => setNewClient(p => ({ ...p, email: e.target.value }))} placeholder="jane@email.com" />
                </label>
                <label style={S.fieldLabel}>Phone
                  <input style={S.input} value={newClient.phone} onChange={e => setNewClient(p => ({ ...p, phone: e.target.value }))} placeholder="(555) 123-4567" />
                </label>
                <label style={S.fieldLabel}>Status
                  <select style={S.input} value={newClient.status} onChange={e => setNewClient(p => ({ ...p, status: e.target.value }))}>
                    <option value="active">Active</option>
                    <option value="onhold">On Hold</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <label style={S.fieldLabel}>Start Date
                  <input style={S.input} type="date" value={newClient.startDate} onChange={e => setNewClient(p => ({ ...p, startDate: e.target.value }))} />
                </label>
              </div>
              <div style={S.formActions}>
                <button style={S.ghostBtn} onClick={() => setView("clients")}>Cancel</button>
                <button style={S.primaryBtn} onClick={saveNewClient}>Save Client</button>
              </div>
            </div>
          </div>
        )}

        {/* CLIENT DETAIL */}
        {view === "detail" && client && (
          <div style={S.page}>
            <button style={S.backBtn} onClick={() => setView("clients")}>{Icons.back}<span>All Clients</span></button>

            {/* Client header */}
            <div style={S.detailHeader}>
              <div style={{ ...S.avatarLg, background: `hsl(${client.id * 47 % 360}, 30%, 80%)` }}>
                {client.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h1 style={S.detailName}>{client.name}</h1>
                <div style={S.detailMeta}>
                  {client.email && <span>{client.email}</span>}
                  {client.phone && <span> · {client.phone}</span>}
                  <span> · Since {fmtDate(client.startDate)}</span>
                </div>
              </div>
              <div style={{ ...S.statusPill, background: STATUS_COLORS[client.status]?.bg, color: STATUS_COLORS[client.status]?.text, marginLeft: "auto" }}>
                {client.status}
              </div>
            </div>

            {/* Detail tabs */}
            <div style={S.detailTabs}>
              {[
                { key: "notes", label: "Session Notes", icon: Icons.note },
                { key: "appointments", label: "Appointments", icon: Icons.calendar },
                { key: "goals", label: "Goals", icon: Icons.target },
              ].map(t => (
                <button key={t.key} onClick={() => setDetailTab(t.key)} style={{ ...S.detailTab, ...(detailTab === t.key ? S.detailTabActive : {}) }}>
                  {t.icon}<span>{t.label}</span>
                  <span style={S.tabCount}>{(client[t.key] || []).length}</span>
                </button>
              ))}
            </div>

            {/* ── SESSION NOTES ── */}
            {detailTab === "notes" && (
              <div style={S.section}>
                <div style={S.formCard}>
                  <h3 style={S.formTitle}>New Session Note</h3>
                  <div style={S.formRow}>
                    <label style={S.fieldLabel}>Date
                      <input style={S.input} type="date" value={noteForm.date} onChange={e => setNoteForm(p => ({ ...p, date: e.target.value }))} />
                    </label>
                    <label style={S.fieldLabel}>Client Mood
                      <select style={S.input} value={noteForm.mood} onChange={e => setNoteForm(p => ({ ...p, mood: e.target.value }))}>
                        <option value="">Select...</option>
                        <option value="positive">Positive</option>
                        <option value="neutral">Neutral</option>
                        <option value="low">Low</option>
                        <option value="anxious">Anxious</option>
                        <option value="distressed">Distressed</option>
                      </select>
                    </label>
                  </div>
                  <label style={S.fieldLabel}>Notes *
                    <textarea style={{ ...S.input, minHeight: 120 }} value={noteForm.content} onChange={e => setNoteForm(p => ({ ...p, content: e.target.value }))} placeholder="Session observations, topics discussed, homework assigned..." />
                  </label>
                  <div style={{ textAlign: "right", marginTop: 12 }}>
                    <button style={S.primaryBtn} onClick={addNote}>Save Note</button>
                  </div>
                </div>

                {(client.notes || []).length === 0 && <p style={S.emptyText}>No session notes yet</p>}
                {(client.notes || []).map(n => (
                  <div key={n.id} style={S.noteCard}>
                    <div style={S.noteHeader}>
                      <span style={S.noteDate}>{fmtDate(n.date)}</span>
                      {n.mood && <span style={S.moodPill}>{n.mood}</span>}
                      <button style={S.iconBtn} onClick={() => deleteItem("notes", n.id)}>{Icons.trash}</button>
                    </div>
                    <p style={S.noteBody}>{n.content}</p>
                  </div>
                ))}
              </div>
            )}

            {/* ── APPOINTMENTS ── */}
            {detailTab === "appointments" && (
              <div style={S.section}>
                <div style={S.formCard}>
                  <h3 style={S.formTitle}>Schedule Appointment</h3>
                  <div style={S.formRow}>
                    <label style={S.fieldLabel}>Date *
                      <input style={S.input} type="date" value={apptForm.date} onChange={e => setApptForm(p => ({ ...p, date: e.target.value }))} />
                    </label>
                    <label style={S.fieldLabel}>Time
                      <input style={S.input} type="time" value={apptForm.time} onChange={e => setApptForm(p => ({ ...p, time: e.target.value }))} />
                    </label>
                  </div>
                  <div style={S.formRow}>
                    <label style={S.fieldLabel}>Duration (min)
                      <select style={S.input} value={apptForm.duration} onChange={e => setApptForm(p => ({ ...p, duration: e.target.value }))}>
                        <option value="25">25 min</option>
                        <option value="50">50 min</option>
                        <option value="75">75 min</option>
                        <option value="90">90 min</option>
                      </select>
                    </label>
                    <label style={S.fieldLabel}>Type
                      <select style={S.input} value={apptForm.type} onChange={e => setApptForm(p => ({ ...p, type: e.target.value }))}>
                        <option>Individual</option>
                        <option>Couples</option>
                        <option>Family</option>
                        <option>Group</option>
                        <option>Intake</option>
                      </select>
                    </label>
                  </div>
                  <label style={S.fieldLabel}>Note
                    <input style={S.input} value={apptForm.note} onChange={e => setApptForm(p => ({ ...p, note: e.target.value }))} placeholder="Optional note..." />
                  </label>
                  <div style={{ textAlign: "right", marginTop: 12 }}>
                    <button style={S.primaryBtn} onClick={addAppt}>Add Appointment</button>
                  </div>
                </div>

                {(client.appointments || []).length === 0 && <p style={S.emptyText}>No appointments scheduled</p>}
                {[...(client.appointments || [])].sort((a, b) => b.date.localeCompare(a.date)).map(a => {
                  const isPast = a.date < today();
                  return (
                    <div key={a.id} style={{ ...S.apptRow, opacity: isPast ? 0.55 : 1 }}>
                      <div style={S.apptRowDate}>
                        <div style={{ fontWeight: 600, fontSize: 20, color: "#3d3832" }}>{new Date(a.date + "T00:00:00").getDate()}</div>
                        <div style={{ fontSize: 12, color: "#8b7e6f" }}>{new Date(a.date + "T00:00:00").toLocaleDateString("en", { month: "short", year: "numeric" })}</div>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, color: "#3d3832" }}>{fmtTime(a.time)} · {a.duration} min</div>
                        <div style={{ fontSize: 13, color: "#8b7e6f", marginTop: 2 }}>{a.type}{a.note && ` — ${a.note}`}</div>
                      </div>
                      {isPast && <span style={{ fontSize: 11, color: "#b5a997", textTransform: "uppercase", letterSpacing: "0.5px" }}>Past</span>}
                      <button style={S.iconBtn} onClick={() => deleteItem("appointments", a.id)}>{Icons.trash}</button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── GOALS ── */}
            {detailTab === "goals" && (
              <div style={S.section}>
                <div style={S.formCard}>
                  <h3 style={S.formTitle}>Add Treatment Goal</h3>
                  <label style={S.fieldLabel}>Goal *
                    <input style={S.input} value={goalForm.title} onChange={e => setGoalForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Reduce anxiety in social settings" />
                  </label>
                  <label style={S.fieldLabel}>Target / Measure
                    <input style={S.input} value={goalForm.target} onChange={e => setGoalForm(p => ({ ...p, target: e.target.value }))} placeholder="e.g. Attend 3 social events per month" />
                  </label>
                  <div style={{ textAlign: "right", marginTop: 12 }}>
                    <button style={S.primaryBtn} onClick={addGoal}>Add Goal</button>
                  </div>
                </div>

                {(client.goals || []).length === 0 && <p style={S.emptyText}>No treatment goals yet</p>}
                {(client.goals || []).map(g => (
                  <div key={g.id} style={S.goalCard}>
                    <div style={S.goalHeader}>
                      <button onClick={() => toggleGoalStatus(g.id)} style={{ ...S.goalCheck, ...(g.status === "achieved" ? S.goalCheckDone : {}) }}>
                        {g.status === "achieved" && Icons.check}
                      </button>
                      <div style={{ flex: 1 }}>
                        <div style={{ ...S.goalTitle, textDecoration: g.status === "achieved" ? "line-through" : "none" }}>{g.title}</div>
                        {g.target && <div style={S.goalTarget}>{g.target}</div>}
                      </div>
                      <button style={S.iconBtn} onClick={() => deleteItem("goals", g.id)}>{Icons.trash}</button>
                    </div>
                    <div style={S.progressWrap}>
                      <div style={S.progressBar}>
                        <div style={{ ...S.progressFill, width: `${g.progress || 0}%` }} />
                      </div>
                      <span style={S.progressLabel}>{g.progress || 0}%</span>
                    </div>
                    <input type="range" min="0" max="100" step="5" value={g.progress || 0} onChange={e => updateGoalProgress(g.id, parseInt(e.target.value))} style={{ width: "100%", marginTop: 4 }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════ STYLES ══════════════ */
const S = {
  root: {
    display: "flex",
    minHeight: "100vh",
    fontFamily: "'Nunito Sans', sans-serif",
    color: "#3d3832",
    background: "#f7f4f0",
  },
  loading: {
    display: "flex", alignItems: "center", justifyContent: "center", gap: 12,
    height: "100vh", fontFamily: "'Nunito Sans', sans-serif",
  },
  spinner: {
    width: 20, height: 20, border: "2px solid #e8e2db", borderTopColor: "#6b8f71",
    borderRadius: "50%", animation: "spin 0.7s linear infinite",
  },

  /* Sidebar */
  sidebar: {
    width: 220, minWidth: 220, background: "#fffdf9", borderRight: "1px solid #ebe5dd",
    display: "flex", flexDirection: "column", padding: "28px 16px 20px",
  },
  brand: { display: "flex", alignItems: "center", gap: 10, marginBottom: 32, padding: "0 4px" },
  brandIcon: { fontSize: 26 },
  brandName: { fontFamily: "'Lora', serif", fontWeight: 700, fontSize: 20, color: "#3d3832" },
  brandSub: { fontSize: 11, color: "#b5a997", letterSpacing: "0.5px", textTransform: "uppercase", marginTop: 1 },
  nav: { display: "flex", flexDirection: "column", gap: 4 },
  navBtn: {
    display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10,
    border: "none", background: "transparent", cursor: "pointer", fontSize: 14, fontWeight: 500,
    color: "#8b7e6f", fontFamily: "inherit", transition: "all 0.15s", textAlign: "left",
  },
  navActive: { background: "#eee9e2", color: "#3d3832", fontWeight: 600 },
  sidebarFooter: { marginTop: "auto", padding: "12px 4px 0", borderTop: "1px solid #ebe5dd" },

  /* Main */
  main: { flex: 1, overflowY: "auto", maxHeight: "100vh" },
  page: { padding: "32px 36px 48px", maxWidth: 780, animation: "fadeIn 0.25s ease" },
  pageHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  pageTitle: { fontFamily: "'Lora', serif", fontSize: 28, fontWeight: 600, margin: 0, color: "#3d3832" },
  pageSubtitle: { fontSize: 14, color: "#b5a997", marginTop: 4 },

  /* Stats */
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, margin: "24px 0 36px" },
  statCard: {
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 14, padding: "20px 18px",
    position: "relative",
  },
  statDot: { width: 8, height: 8, borderRadius: "50%", marginBottom: 12 },
  statValue: { fontFamily: "'Lora', serif", fontSize: 32, fontWeight: 700, color: "#3d3832", lineHeight: 1 },
  statLabel: { fontSize: 13, color: "#b5a997", marginTop: 6 },

  /* Search */
  searchWrap: { position: "relative", marginBottom: 20 },
  searchIconWrap: { position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#c4b9ab", pointerEvents: "none" },
  searchInput: {
    width: "100%", boxSizing: "border-box", padding: "11px 16px 11px 42px", fontSize: 14,
    border: "1px solid #e8e2db", borderRadius: 10, background: "#fffdf9", fontFamily: "inherit",
  },

  /* Client list */
  clientList: { display: "flex", flexDirection: "column", gap: 8 },
  clientCard: {
    display: "flex", alignItems: "center", gap: 14, padding: "14px 16px",
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 12,
    cursor: "pointer", transition: "all 0.15s",
  },
  avatar: {
    width: 42, height: 42, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: 700, fontSize: 14, color: "#fff", flexShrink: 0,
  },
  avatarLg: {
    width: 56, height: 56, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: 700, fontSize: 18, color: "#fff", flexShrink: 0,
  },
  clientInfo: { flex: 1 },
  clientName: { fontWeight: 600, fontSize: 15 },
  clientMeta: { fontSize: 13, color: "#b5a997", marginTop: 2 },
  statusPill: {
    fontSize: 11, fontWeight: 600, textTransform: "capitalize", padding: "3px 10px",
    borderRadius: 20, letterSpacing: "0.3px",
  },

  /* Back */
  backBtn: {
    display: "flex", alignItems: "center", gap: 6, background: "none", border: "none",
    color: "#8b7e6f", fontSize: 14, cursor: "pointer", padding: 0, marginBottom: 20, fontFamily: "inherit",
  },

  /* Detail header */
  detailHeader: { display: "flex", alignItems: "center", gap: 16, marginBottom: 24 },
  detailName: { fontFamily: "'Lora', serif", fontSize: 26, fontWeight: 600, margin: 0 },
  detailMeta: { fontSize: 13, color: "#b5a997", marginTop: 4 },

  /* Detail tabs */
  detailTabs: { display: "flex", gap: 0, borderBottom: "1px solid #ebe5dd", marginBottom: 24 },
  detailTab: {
    display: "flex", alignItems: "center", gap: 7, padding: "10px 16px", border: "none",
    background: "none", fontSize: 13, fontWeight: 500, color: "#b5a997", cursor: "pointer",
    borderBottom: "2px solid transparent", marginBottom: -1, fontFamily: "inherit", transition: "all 0.15s",
  },
  detailTabActive: { color: "#3d3832", borderBottomColor: "#6b8f71" },
  tabCount: {
    background: "#eee9e2", fontSize: 11, fontWeight: 700, borderRadius: 8,
    padding: "1px 6px", marginLeft: 2,
  },

  section: { display: "flex", flexDirection: "column", gap: 16 },

  /* Forms */
  formCard: {
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 14, padding: 24,
  },
  formTitle: { fontFamily: "'Lora', serif", fontSize: 17, fontWeight: 600, margin: "0 0 16px" },
  formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  formRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 },
  formActions: { display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20, borderTop: "1px solid #ebe5dd", paddingTop: 16 },
  fieldLabel: { display: "flex", flexDirection: "column", gap: 5, fontSize: 12, fontWeight: 600, color: "#8b7e6f", textTransform: "uppercase", letterSpacing: "0.4px" },
  input: {
    padding: "10px 14px", fontSize: 14, border: "1px solid #e8e2db", borderRadius: 8,
    background: "#fff", fontFamily: "'Nunito Sans', sans-serif", color: "#3d3832",
  },

  /* Buttons */
  primaryBtn: {
    display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", fontSize: 13,
    fontWeight: 600, border: "none", borderRadius: 10, background: "#6b8f71", color: "#fff",
    cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
  },
  ghostBtn: {
    padding: "10px 20px", fontSize: 13, fontWeight: 600, border: "1px solid #e8e2db",
    borderRadius: 10, background: "transparent", color: "#8b7e6f", cursor: "pointer", fontFamily: "inherit",
  },
  iconBtn: {
    background: "none", border: "none", color: "#d4ccc2", cursor: "pointer", padding: 4,
    borderRadius: 6, transition: "color 0.15s", flexShrink: 0,
  },

  /* Appointment list */
  apptList: { display: "flex", flexDirection: "column", gap: 8 },
  apptCard: {
    display: "flex", alignItems: "center", gap: 16, padding: "14px 18px",
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 12,
    cursor: "pointer", transition: "all 0.15s",
  },
  apptDate: { textAlign: "center", minWidth: 40 },
  apptDay: { fontSize: 22, fontWeight: 700, color: "#3d3832", fontFamily: "'Lora', serif", lineHeight: 1 },
  apptMonth: { fontSize: 12, color: "#b5a997", textTransform: "uppercase" },
  apptInfo: { flex: 1 },
  apptName: { fontWeight: 600, fontSize: 14 },
  apptMeta: { fontSize: 13, color: "#b5a997", marginTop: 2 },

  apptRow: {
    display: "flex", alignItems: "center", gap: 16, padding: "16px 18px",
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 12,
  },
  apptRowDate: { textAlign: "center", minWidth: 44 },

  /* Notes */
  noteCard: {
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 12, padding: "16px 20px",
  },
  noteHeader: { display: "flex", alignItems: "center", gap: 10, marginBottom: 10 },
  noteDate: { fontWeight: 600, fontSize: 13, color: "#6b8f71" },
  moodPill: {
    fontSize: 11, fontWeight: 600, textTransform: "capitalize", padding: "2px 9px",
    borderRadius: 12, background: "#f0ebe4", color: "#8b7e6f",
  },
  noteBody: { fontSize: 14, lineHeight: 1.7, color: "#5a5249", margin: 0, whiteSpace: "pre-wrap" },

  /* Goals */
  goalCard: {
    background: "#fffdf9", border: "1px solid #ebe5dd", borderRadius: 12, padding: "16px 20px",
  },
  goalHeader: { display: "flex", alignItems: "flex-start", gap: 12 },
  goalCheck: {
    width: 26, height: 26, borderRadius: "50%", border: "2px solid #d4ccc2",
    background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
    flexShrink: 0, color: "transparent", transition: "all 0.15s", marginTop: 1,
  },
  goalCheckDone: { background: "#6b8f71", borderColor: "#6b8f71", color: "#fff" },
  goalTitle: { fontWeight: 600, fontSize: 15, color: "#3d3832" },
  goalTarget: { fontSize: 13, color: "#b5a997", marginTop: 3 },
  progressWrap: { display: "flex", alignItems: "center", gap: 10, marginTop: 14 },
  progressBar: { flex: 1, height: 6, background: "#e8e2db", borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", background: "linear-gradient(90deg, #6b8f71, #8fb896)", borderRadius: 3, transition: "width 0.3s" },
  progressLabel: { fontSize: 12, fontWeight: 600, color: "#8b7e6f", minWidth: 32 },

  emptyText: { textAlign: "center", color: "#c4b9ab", fontSize: 14, padding: "32px 0" },
};
