import { useState, useEffect } from "react";
import { api } from "../api/consultationApi";
import PatientForm     from "../components/PatientForm";
import QuestionAnswer  from "../components/QuestionAnswer";
import PhysicianReview from "../components/PhysicianReview";
import FinalReport     from "../components/FinalReport";

const STEPS = ["Saisie patient", "Entretien", "Synthèse", "Médecin", "Rapport"];

const DEFAULT_QUESTIONS = [
  "Quels sont vos symptômes principaux ?",
  "Depuis combien de temps avez-vous ces symptômes ?",
  "Avez-vous de la fièvre ? Si oui, quelle température ?",
  "Avez-vous des antécédents médicaux ou des allergies ?",
  "Prenez-vous des médicaments actuellement ?",
];

export default function Consultation() {
  const [screen,    setScreen]    = useState("form");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);
  const [threadId,  setThreadId]  = useState(null);
  const [questions, setQuestions] = useState(DEFAULT_QUESTIONS);
  const [data,      setData]      = useState({});
  const [initDone,  setInitDone]  = useState(false);

  const stepIdx = {
    form: 0, questions: 1, synthesis: 2, physician: 3, report: 4
  }[screen] ?? 0;

  // Init session au chargement
  useEffect(() => {
    (async () => {
      try {
        const sess = await api.startSession();
        setThreadId(sess.thread_id);
        setQuestions(sess.questions || DEFAULT_QUESTIONS);
      } catch {
        setError("Backend non disponible — mode démonstration activé.");
        setQuestions(DEFAULT_QUESTIONS);
      } finally {
        setInitDone(true);
      }
    })();
  }, []);

  // ── Soumission formulaire patient ──
  const handleFormSubmit = async ({ patientName, patientCase, answers }) => {
    setError(null);
    setLoading(true);

    try {
      const result = await api.startConsultation({
        patient_name: patientName,
        patient_case: patientCase,
        answers,
      });

      // Use thread id returned by backend and show synthesis screen
      const tid = result.thread_id;
      setThreadId(tid);

      setData({ patient_name: patientName, thread_id: tid });
      setScreen("synthesis");

      // If backend returned immediate summary, use it
      if (result.diagnostic_summary || result.current_state?.diagnostic_summary) {
        setData(d => ({
          ...d,
          diagnostic_summary: result.diagnostic_summary || result.current_state.diagnostic_summary,
          interim_care: result.interim_care || result.current_state.interim_care,
        }));
        setLoading(false);
        return;
      }

      // Otherwise poll status until diagnostic_summary is available
      const poll = async () => {
        try {
          const status = await api.getStatus(tid);
          const cs = status.current_state || status.current_state;
          if (cs && cs.diagnostic_summary) {
            setData(d => ({ ...d, diagnostic_summary: cs.diagnostic_summary, interim_care: cs.interim_care }));
            setLoading(false);
            return;
          }
        } catch (e) {
          console.warn('Poll error', e);
        }
        setTimeout(poll, 1000);
      };
      poll();

    } catch (e) {
      console.error("Erreur startConsultation:", e);
      // Fallback demo
      const fakeId = crypto.randomUUID();
      const fakeSummary = `Synthèse simulée pour ${patientName}: ` + answers.filter(Boolean).slice(0, 3).join(" / ");
      const fakeCare = "Repos, hydratation, paracétamol si fièvre, consulter si aggravation.";
      setThreadId(fakeId);
      setData({ patient_name: patientName, thread_id: fakeId, diagnostic_summary: fakeSummary, interim_care: fakeCare });
      setScreen("synthesis");
      setLoading(false);
    }
  };

  // ── Validation médecin ──
  const handlePhysicianSubmit = async ({ physician_treatment, physician_notes }) => {
    setError(null);
    setLoading(true);
    try {
      const result = await api.resumeConsultation({
        thread_id: threadId,
        physician_treatment,
        physician_notes,
      });
      setData(d => ({
        ...d,
        physician_treatment,
        final_report: result.final_report,
      }));
      setScreen("report");
    } catch (e) {
      console.error("Erreur physician:", e);
      const final =
        `RAPPORT CLINIQUE FINAL\n` +
        `═══════════════════════════\n\n` +
        `Patient : ${data.patient_name}\n\n` +
        `Synthèse clinique :\n${data.diagnostic_summary}\n\n` +
        `Recommandation intermédiaire :\n${data.interim_care}\n\n` +
        `Traitement prescrit :\n${physician_treatment}\n\n` +
        (physician_notes ? `Notes complémentaires :\n${physician_notes}\n\n` : "") +
        `Ce système ne remplace pas une consultation médicale.`;
      setData(d => ({
        ...d,
        physician_treatment,
        final_report: final,
      }));
      setScreen("report");
    } finally {
      setLoading(false);
    }
  };

  // ── Reset ──
  const handleReset = async () => {
    setScreen("form");
    setData({});
    setError(null);
    try {
      const sess = await api.startSession();
      setThreadId(sess.thread_id);
      setQuestions(sess.questions || DEFAULT_QUESTIONS);
    } catch {
      setThreadId(null);
    }
  };

  return (
    <div className="flex min-h-screen">

      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="logo-wrap">
          <div className="logo-mark">Rx</div>
          <div>
            <div className="logo-title">MedAgent</div>
            <div className="logo-sub">Orientation clinique</div>
          </div>
        </div>

        <nav className="steps-nav">
          {STEPS.map((label, i) => {
            const s = i < stepIdx ? "done" : i === stepIdx ? "active" : "pending";
            return (
              <div key={i} className={`step-item ${s === "active" ? "active" : ""}`}>
                <div className={`step-dot ${s}`}>
                  {s === "done" ? "✓" : i + 1}
                </div>
                <span className={`step-label ${s}`}>{label}</span>
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {threadId && (
            <div className="session-box">
              <div className="session-label">Session</div>
              <div className="session-id">{threadId.slice(0, 18)}…</div>
            </div>
          )}
          <div className="pill-academic">Usage académique uniquement</div>
          <div className="sidebar-tech">LangGraph · FastAPI · MCP · React</div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="main-panel">
        <div className="main-inner">

          {/* Mobile header */}
          <div className="mobile-header">
            <div className="mobile-logo">Rx</div>
            <strong style={{ color: "#e2e8f0" }}>MedAgent</strong>
            <div className="step-bars" style={{ marginLeft: "auto" }}>
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className={`step-bar ${
                    i < stepIdx ? "done" : i === stepIdx ? "active" : ""
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Error banner */}
          {error && (
            <div className="error-banner">
              <span>⚠</span>
              <span style={{ flex: 1 }}>{error}</span>
              <button className="error-close" onClick={() => setError(null)}>✕</button>
            </div>
          )}

          {/* Init loading */}
          {!initDone && !error && (
            <div className="loading-banner">
              <span className="spinner" />
              Connexion au backend…
            </div>
          )}

          {/* Screens */}
          {initDone && (
            <div className="fade-in" key={screen}>

              {screen === "form" && (
                <PatientForm
                  questions={questions}
                  onSubmit={handleFormSubmit}
                  loading={loading}
                />
              )}

              {screen === "synthesis" && (
                <div className="space-y-4">
                  <QuestionAnswer data={data} />
                  <div className="btn-row right">
                    <button
                      className="btn btn-violet"
                      onClick={() => setScreen("physician")}
                    >
                      Accéder à la revue médecin →
                    </button>
                  </div>
                </div>
              )}

              {screen === "physician" && (
                <PhysicianReview
                  data={data}
                  onSubmit={handlePhysicianSubmit}
                  loading={loading}
                />
              )}

              {screen === "report" && (
                <FinalReport
                  data={{ ...data, thread_id: threadId }}
                  onReset={handleReset}
                />
              )}

            </div>
          )}
        </div>
      </main>
    </div>
  );
}