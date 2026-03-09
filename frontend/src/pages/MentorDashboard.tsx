import { useEffect, useState } from "react";
import { lessonsApi, sessionsApi } from "../api";
import { useAuth } from "../contexts/AuthContext";
import type { Lesson, Session } from "../types";

export default function MentorDashboard() {
  const { user } = useAuth();

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  // lesson form
  const [lTitle, setLTitle] = useState("");
  const [lDesc,  setLDesc]  = useState("");
  const [lessonErr, setLessonErr] = useState("");
  const [lessonOk,  setLessonOk]  = useState("");

  // session form
  const [sLessonId, setSLessonId] = useState("");
  const [sDate,     setSDate]     = useState("");
  const [sTopic,    setSTopic]    = useState("");
  const [sessionErr, setSessionErr] = useState("");
  const [sessionOk,  setSessionOk]  = useState("");

  // sessions-per-lesson view
  const [viewLessonId, setViewLessonId] = useState<number | null>(null);
  const [lessonSessions, setLessonSessions] = useState<Session[]>([]);
  const [loadingLessonSessions, setLoadingLessonSessions] = useState(false);

  // per-session notes + summarize
  const [notesSessionId, setNotesSessionId] = useState<number | null>(null);
  const [notesText, setNotesText] = useState("");
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesErr, setNotesErr] = useState("");

  // LLM summarize (raw text — standalone)
  const [llmText,    setLlmText]    = useState("");
  const [llmSummary, setLlmSummary] = useState("");
  const [llmErr,     setLlmErr]     = useState("");
  const [llmLoading, setLlmLoading] = useState(false);

  useEffect(() => {
    lessonsApi.list().then(setLessons).catch(() => {});
    sessionsApi.list().then(setSessions).catch(() => {});
  }, []);

  // ── Create lesson ──────────────────────────────────────
  async function createLesson() {
    if (!lTitle.trim() || !lDesc.trim()) return;
    setLessonErr(""); setLessonOk("");
    try {
      const l = await lessonsApi.create({ title: lTitle.trim(), description: lDesc.trim() });
      setLessons(p => [...p, l]);
      setLTitle(""); setLDesc("");
      setLessonOk(`Lesson "${l.title}" created successfully.`);
    } catch (e) { setLessonErr(e instanceof Error ? e.message : "Failed to create lesson."); }
  }

  // ── Create session ─────────────────────────────────────
  async function createSession() {
    if (!sLessonId || !sDate || !sTopic.trim()) return;
    setSessionErr(""); setSessionOk("");
    try {
      const s = await sessionsApi.create({ lessonId: Number(sLessonId), date: new Date(sDate).toISOString(), topic: sTopic.trim() });
      const lesson = lessons.find(l => l.id === s.lessonId);
      setSessions(p => [{ ...s, lesson }, ...p]);
      setSLessonId(""); setSDate(""); setSTopic("");
      setSessionOk(`Session "${s.topic}" logged. You can now add notes and generate a summary.`);
    } catch (e) { setSessionErr(e instanceof Error ? e.message : "Failed to log session."); }
  }

  // ── View sessions for a specific lesson ───────────────
  async function viewSessions(lessonId: number) {
    if (viewLessonId === lessonId) { setViewLessonId(null); setLessonSessions([]); return; }
    setViewLessonId(lessonId);
    setLoadingLessonSessions(true);
    try {
      const data = await lessonsApi.sessions(lessonId);
      setLessonSessions(data);
    } finally { setLoadingLessonSessions(false); }
  }

  // ── Generate summary for a specific session from notes ─
  async function generateSessionSummary(sessionId: number) {
    if (!notesText.trim() || notesText.trim().length < 50) return;
    setNotesLoading(true); setNotesErr("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`/llm/summarize/${sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: notesText }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      // Update the session in local state with the returned summary
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, summary: json.data.summary } : s));
      setNotesSessionId(null);
      setNotesText("");
    } catch (e) { setNotesErr(e instanceof Error ? e.message : "Failed to generate summary."); }
    finally { setNotesLoading(false); }
  }

  // ── LLM summarize (raw text) ───────────────────────────
  async function summarizeText() {
    if (!llmText.trim()) return;
    setLlmErr(""); setLlmSummary(""); setLlmLoading(true);
    try {
      const res = await fetch("/llm/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ text: llmText }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setLlmSummary(json.data.summary);
    } catch (e) { setLlmErr(e instanceof Error ? e.message : "Failed to generate summary."); }
    finally { setLlmLoading(false); }
  }

  const myLessons = lessons.filter(l => l.mentorId === user?.id);

  return (
    <div className="container dashboard">
      <h2>Welcome, {user?.name}</h2>

      {/* ── 1. Create Lesson ──────────────────────────────── */}
      <section className="section">
        <h3>My Lessons <span className="route-badge">POST /lessons</span></h3>
        {lessonErr && <div className="alert alert-error">{lessonErr}</div>}
        {lessonOk  && <div className="alert alert-success">{lessonOk}</div>}
        <div className="inline-form">
          <input placeholder="Lesson title *" value={lTitle} onChange={e => setLTitle(e.target.value)} />
          <input placeholder="Description *" value={lDesc} onChange={e => setLDesc(e.target.value)} />
          <button className="btn btn-primary btn-sm" onClick={createLesson}>Create Lesson</button>
        </div>

        {myLessons.length === 0
          ? <p className="empty">You have not created any lessons yet.</p>
          : <div className="list">
              {myLessons.map(l => (
                <div key={l.id} style={{marginBottom:".5rem"}}>
                  <div className="list-item" style={{flexDirection:"column",alignItems:"flex-start",gap:".4rem"}}>
                    <div style={{display:"flex",width:"100%",justifyContent:"space-between",alignItems:"center"}}>
                      <div className="info">
                        <strong>{l.title}</strong>
                        <small>{l.description}</small>
                      </div>
                      <button className="btn btn-outline btn-sm" onClick={() => viewSessions(l.id)}>
                        {viewLessonId === l.id ? "Hide Sessions" : "View Sessions"}
                      </button>
                    </div>

                    {/* Inline sessions per lesson — GET /lessons/:id/sessions */}
                    {viewLessonId === l.id && (
                      <div style={{width:"100%",paddingLeft:"1rem",borderLeft:"2px solid var(--border)"}}>
                        {loadingLessonSessions
                          ? <p className="empty">Loading sessions…</p>
                          : lessonSessions.length === 0
                          ? <p className="empty">No sessions logged for this lesson yet.</p>
                          : lessonSessions.map(s => (
                              <div key={s.id} className="list-item" style={{marginBottom:".4rem",flexDirection:"column",alignItems:"flex-start",gap:".3rem"}}>
                                <div className="info">
                                  <strong>{s.topic}</strong>
                                  <small>{new Date(s.date).toLocaleString()}</small>
                                </div>
                                {s.summary && <div className="summary-box">{s.summary}</div>}
                              </div>
                            ))
                        }
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
        }
      </section>

      {/* ── 2. Log Session ────────────────────────────────── */}
      <section className="section">
        <h3>Log a Session <span className="route-badge">POST /sessions</span></h3>
        {sessionErr && <div className="alert alert-error">{sessionErr}</div>}
        {sessionOk  && <div className="alert alert-success">{sessionOk}</div>}
        {myLessons.length > 0
          ? <div className="inline-form">
              <select value={sLessonId} onChange={e => setSLessonId(e.target.value)}>
                <option value="">Select lesson…</option>
                {myLessons.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
              <input type="datetime-local" value={sDate} onChange={e => setSDate(e.target.value)} />
              <input placeholder="Session topic (e.g. Variables & Expressions) *" value={sTopic} onChange={e => setSTopic(e.target.value)} />
              <button className="btn btn-primary btn-sm" onClick={createSession}>Log Session</button>
            </div>
          : <p className="empty">Create a lesson first to log sessions.</p>
        }

        {sessions.length > 0 && (
          <div className="list" style={{marginTop:".5rem"}}>
            {sessions.map(s => (
              <div key={s.id} className="list-item" style={{flexDirection:"column",alignItems:"flex-start",gap:".4rem"}}>
                <div style={{display:"flex",width:"100%",justifyContent:"space-between",alignItems:"flex-start"}}>
                  <div className="info">
                    <strong>{s.topic}</strong>
                    <small>{s.lesson?.title ?? lessons.find(l=>l.id===s.lessonId)?.title} · {new Date(s.date).toLocaleString()}</small>
                  </div>
                  {!s.summary && (
                    <button
                      className="btn btn-outline btn-sm"
                      style={{whiteSpace:"nowrap"}}
                      onClick={() => { setNotesSessionId(notesSessionId === s.id ? null : s.id); setNotesText(""); setNotesErr(""); }}
                    >
                      {notesSessionId === s.id ? "Cancel" : "Add Notes & Summarize"}
                    </button>
                  )}
                </div>

                {/* Notes input for this session */}
                {notesSessionId === s.id && (
                  <div style={{width:"100%",paddingLeft:"1rem",borderLeft:"2px solid var(--border)"}}>
                    <p style={{fontSize:".8rem",color:"var(--muted)",margin:"0 0 .4rem"}}>
                      Write what happened in this session. The AI will generate a bullet-point summary from your notes.
                    </p>
                    {notesErr && <div className="alert alert-error" style={{marginBottom:".4rem"}}>{notesErr}</div>}
                    <div className="form-group">
                      <textarea
                        rows={4}
                        placeholder="e.g. Today we covered how variables represent unknown values. Students practiced writing expressions with one and two variables. We worked through real-world examples like calculating area…"
                        value={notesText}
                        onChange={e => setNotesText(e.target.value)}
                        style={{resize:"vertical"}}
                      />
                      <small style={{color:"var(--muted)"}}>{notesText.length} / 10,000 chars · minimum 50</small>
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => generateSessionSummary(s.id)}
                      disabled={notesLoading || notesText.trim().length < 50}
                    >
                      {notesLoading ? "Generating…" : "Generate Summary"}
                    </button>
                  </div>
                )}

                {s.summary && <div className="summary-box" style={{width:"100%"}}>{s.summary}</div>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 3. LLM Summarize (standalone) ─────────────────── */}
      <section className="section">
        <h3>Summarize Any Text <span className="route-badge">POST /llm/summarize</span></h3>
        <p style={{fontSize:".85rem",color:"var(--muted)",marginBottom:".75rem"}}>
          Paste any text (50–10,000 chars) and get a bullet-point summary via Gemini AI.
        </p>
        {llmErr && <div className="alert alert-error">{llmErr}</div>}
        <div className="form-group">
          <textarea
            rows={5}
            placeholder="Paste text to summarize…"
            value={llmText}
            onChange={e => setLlmText(e.target.value)}
            style={{resize:"vertical"}}
          />
          <small style={{color:"var(--muted)"}}>{llmText.length} / 10,000 characters</small>
        </div>
        <button className="btn btn-primary" onClick={summarizeText} disabled={llmLoading || llmText.trim().length < 50}>
          {llmLoading ? "Generating summary…" : "Generate Summary"}
        </button>
        {llmSummary && (
          <div style={{marginTop:"1rem"}}>
            <strong style={{fontSize:".875rem"}}>Summary:</strong>
            <div className="summary-box" style={{marginTop:".4rem"}}>{llmSummary}</div>
          </div>
        )}
      </section>
    </div>
  );
}
