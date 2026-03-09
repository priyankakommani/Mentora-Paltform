import { useEffect, useState } from "react";
import { studentsApi, lessonsApi, bookingsApi, sessionsApi } from "../api";
import { useAuth } from "../contexts/AuthContext";
import type { Student, Lesson, Booking, Session } from "../types";

export default function ParentDashboard() {
  const { user } = useAuth();

  const [students, setStudents] = useState<Student[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);

  // forms
  const [studentName, setStudentName] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [bookStudentId, setBookStudentId] = useState("");
  const [bookLessonId, setBookLessonId] = useState("");

  const [studentErr, setStudentErr] = useState("");
  const [bookErr, setBookErr] = useState("");
  const [studentOk, setStudentOk] = useState("");
  const [bookOk, setBookOk] = useState("");

  // per-session enroll
  const [enrollSessionId, setEnrollSessionId] = useState<number | null>(null);
  const [enrollStudentId, setEnrollStudentId] = useState("");
  const [enrollErr, setEnrollErr] = useState("");
  const [enrollOk, setEnrollOk] = useState("");
  const [enrollLoading, setEnrollLoading] = useState(false);

  useEffect(() => {
    studentsApi.list().then(setStudents).catch(() => {});
    lessonsApi.list().then(setLessons).catch(() => {});
    bookingsApi.list().then(setBookings).catch(() => {});
    sessionsApi.list().then(setSessions).catch(() => {});
  }, []);

  async function createStudent() {
    if (!studentName.trim()) return;
    setStudentErr(""); setStudentOk("");
    try {
      const s = await studentsApi.create({ name: studentName.trim(), email: studentEmail.trim() || undefined });
      setStudents(p => [...p, s]);
      setStudentName(""); setStudentEmail("");
      setStudentOk(`Student "${s.name}" added successfully.`);
    } catch (e) { setStudentErr(e instanceof Error ? e.message : "Failed to add student."); }
  }

  async function createBooking() {
    if (!bookStudentId || !bookLessonId) return;
    setBookErr(""); setBookOk("");
    try {
      const b = await bookingsApi.create({ studentId: Number(bookStudentId), lessonId: Number(bookLessonId) });
      setBookings(p => [...p, b]);
      sessionsApi.list().then(setSessions).catch(() => {});
      setBookStudentId(""); setBookLessonId("");
      const sName = students.find(s => s.id === b.studentId)?.name ?? "";
      const lName = lessons.find(l => l.id === b.lessonId)?.title ?? "";
      setBookOk(`Successfully booked ${sName} into "${lName}".`);
    } catch (e) { setBookErr(e instanceof Error ? e.message : "Failed to create booking."); }
  }

  async function enrollStudent(sessionId: number) {
    if (!enrollStudentId) return;
    setEnrollErr(""); setEnrollOk(""); setEnrollLoading(true);
    try {
      await sessionsApi.addAttendee(sessionId, Number(enrollStudentId));
      const studentName = students.find(s => s.id === Number(enrollStudentId))?.name ?? "";
      setEnrollOk(`${studentName} enrolled successfully.`);
      setEnrollStudentId("");
      setEnrollSessionId(null);
      // refresh sessions to update attendees list
      sessionsApi.list().then(setSessions).catch(() => {});
    } catch (e) { setEnrollErr(e instanceof Error ? e.message : "Failed to enroll student."); }
    finally { setEnrollLoading(false); }
  }

  const bookedLessonIds = new Set(bookings.map(b => b.lessonId));
  const bookedSessions = sessions.filter(s => bookedLessonIds.has(s.lessonId));

  // Returns students eligible to enroll in a session (booked for that lesson, not already enrolled)
  function eligibleStudents(session: Session) {
    const bookedStudentIds = bookings
      .filter(b => b.lessonId === session.lessonId)
      .map(b => b.studentId);
    const enrolledIds = new Set((session.attendees ?? []).map(a => a.studentId));
    return students.filter(s => bookedStudentIds.includes(s.id) && !enrolledIds.has(s.id));
  }

  return (
    <div className="container dashboard">
      <h2>Welcome, {user?.name}</h2>

      {/* ── 1. Create Student ─────────────────────────────── */}
      <section className="section">
        <h3>My Students <span className="route-badge">POST /students</span></h3>
        {studentErr && <div className="alert alert-error">{studentErr}</div>}
        {studentOk  && <div className="alert alert-success">{studentOk}</div>}
        <div className="inline-form">
          <input placeholder="Student name *" value={studentName} onChange={e => setStudentName(e.target.value)} />
          <input placeholder="Email (optional)" value={studentEmail} onChange={e => setStudentEmail(e.target.value)} />
          <button className="btn btn-primary btn-sm" onClick={createStudent}>Add Student</button>
        </div>
        {students.length === 0
          ? <p className="empty">No students added yet.</p>
          : <div className="list">
              {students.map(s => (
                <div key={s.id} className="list-item">
                  <div className="info">
                    <strong>{s.name}</strong>
                    {s.email && <small>{s.email}</small>}
                  </div>
                </div>
              ))}
            </div>
        }
      </section>

      {/* ── 2. Browse Lessons ─────────────────────────────── */}
      <section className="section">
        <h3>Available Lessons <span className="route-badge">GET /lessons</span></h3>
        {lessons.length === 0
          ? <p className="empty">No lessons available yet. Check back soon.</p>
          : <div className="list">
              {lessons.map(l => (
                <div key={l.id} className="list-item">
                  <div className="info">
                    <strong>{l.title}</strong>
                    <small>{l.description}</small>
                  </div>
                  {bookedLessonIds.has(l.id) && (
                    <span style={{fontSize:".75rem",color:"#166534",fontWeight:600,background:"#f0fdf4",padding:".2rem .5rem",borderRadius:"4px"}}>Booked</span>
                  )}
                </div>
              ))}
            </div>
        }
      </section>

      {/* ── 3. Book a Student ─────────────────────────────── */}
      <section className="section">
        <h3>Book a Lesson <span className="route-badge">POST /bookings</span></h3>
        {bookErr && <div className="alert alert-error">{bookErr}</div>}
        {bookOk  && <div className="alert alert-success">{bookOk}</div>}
        {students.length > 0 && lessons.length > 0
          ? <div className="inline-form">
              <select value={bookStudentId} onChange={e => setBookStudentId(e.target.value)}>
                <option value="">Select student…</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={bookLessonId} onChange={e => setBookLessonId(e.target.value)}>
                <option value="">Select lesson…</option>
                {lessons.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
              </select>
              <button className="btn btn-primary btn-sm" onClick={createBooking}>Book Now</button>
            </div>
          : <p className="empty">Add a student and wait for mentors to create lessons first.</p>
        }
        {bookings.length > 0 && (
          <div className="list" style={{marginTop:".5rem"}}>
            {bookings.map(b => (
              <div key={b.id} className="list-item">
                <div className="info">
                  <strong>{students.find(s=>s.id===b.studentId)?.name ?? "Unknown student"}</strong>
                  <small>Enrolled in: {lessons.find(l=>l.id===b.lessonId)?.title ?? "Unknown lesson"}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── 4. Sessions for booked lessons ────────────────── */}
      <section className="section">
        <h3>Upcoming Sessions <span className="route-badge">POST /sessions/:id/attendees</span></h3>
        <p style={{fontSize:".85rem",color:"var(--muted)",marginBottom:".75rem"}}>
          Sessions from lessons your students are booked into. Enroll your student to mark attendance.
        </p>
        {enrollOk && <div className="alert alert-success">{enrollOk}</div>}
        {bookedSessions.length === 0
          ? <p className="empty">No sessions scheduled for your booked lessons yet.</p>
          : <div className="list">
              {bookedSessions.map(s => {
                const eligible = eligibleStudents(s);
                const enrolled = (s.attendees ?? []);
                return (
                  <div key={s.id} className="list-item" style={{flexDirection:"column",alignItems:"flex-start",gap:".4rem"}}>
                    <div style={{display:"flex",width:"100%",justifyContent:"space-between",alignItems:"flex-start"}}>
                      <div className="info">
                        <strong>{s.topic}</strong>
                        <small>{s.lesson?.title ?? lessons.find(l=>l.id===s.lessonId)?.title} · {new Date(s.date).toLocaleString()}</small>
                      </div>
                      {eligible.length > 0 && (
                        <button
                          className="btn btn-outline btn-sm"
                          style={{whiteSpace:"nowrap"}}
                          onClick={() => { setEnrollSessionId(enrollSessionId === s.id ? null : s.id); setEnrollStudentId(""); setEnrollErr(""); }}
                        >
                          {enrollSessionId === s.id ? "Cancel" : "Enroll Student"}
                        </button>
                      )}
                    </div>

                    {/* Already enrolled students */}
                    {enrolled.length > 0 && (
                      <div style={{fontSize:".8rem",color:"#166534"}}>
                        Enrolled: {enrolled.map(a => a.student?.name ?? students.find(st=>st.id===a.studentId)?.name ?? `Student #${a.studentId}`).join(", ")}
                      </div>
                    )}

                    {/* Enroll form */}
                    {enrollSessionId === s.id && (
                      <div style={{width:"100%",paddingLeft:"1rem",borderLeft:"2px solid var(--border)"}}>
                        {enrollErr && <div className="alert alert-error" style={{marginBottom:".4rem"}}>{enrollErr}</div>}
                        <div className="inline-form">
                          <select value={enrollStudentId} onChange={e => setEnrollStudentId(e.target.value)}>
                            <option value="">Select student to enroll…</option>
                            {eligible.map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
                          </select>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => enrollStudent(s.id)}
                            disabled={!enrollStudentId || enrollLoading}
                          >
                            {enrollLoading ? "Enrolling…" : "Confirm Enroll"}
                          </button>
                        </div>
                      </div>
                    )}

                    {s.summary && <div className="summary-box" style={{width:"100%"}}>{s.summary}</div>}
                  </div>
                );
              })}
            </div>
        }
      </section>
    </div>
  );
}
