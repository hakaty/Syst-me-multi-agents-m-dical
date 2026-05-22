import { useState } from "react";

const Spinner = () => (
  <span className="spinner" />
);

function PatientForm({ questions, onSubmit, loading }) {
  const [patientName, setPatientName] = useState("");
  const [patientCase, setPatientCase] = useState("");
  const [answers, setAnswers]         = useState(Array(5).fill(""));
  const [step, setStep]               = useState("case");

  const filledAnswers = answers.filter(a => a.trim()).length;
  const progress = step === "case" ? 10 : 10 + filledAnswers * 18;

  const setAnswer = (i, v) => { const a = [...answers]; a[i] = v; setAnswers(a); };

  return (
    <div className="space-y-5">
      {/* Progress */}
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {step === "case" ? (
        <form onSubmit={e => { e.preventDefault(); if (patientName && patientCase) setStep("questions"); }}
              className="space-y-5">

          <div>
            <div className="section-step">Étape 01</div>
            <div className="section-title">Identification du patient</div>
            <div className="section-sub">Renseignez les informations de base du patient.</div>
          </div>

          {/* Nom */}
          <div className="card" style={{ padding: "1.1rem 1.25rem" }}>
            <div className="field-group">
              <label className="field-label">
                <span className="req">*</span>Nom du patient
              </label>
              <input
                className="field-input"
                type="text"
                placeholder="Ex : Jean Dupont"
                value={patientName}
                onChange={e => setPatientName(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Description */}
          <div className="card" style={{ padding: "1.1rem 1.25rem" }}>
            <div className="field-group">
              <label className="field-label">
                <span className="req">*</span>Description du cas initial
              </label>
              <p className="field-hint">Symptômes, âge, antécédents connus…</p>
              <textarea
                className="field-textarea"
                rows={5}
                placeholder="Ex : Patient 45 ans, fièvre 38.5°C depuis 48h, toux sèche, fatigue…"
                value={patientCase}
                onChange={e => setPatientCase(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="btn-row right">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!patientName.trim() || !patientCase.trim()}
            >
              Continuer →
            </button>
          </div>
        </form>

      ) : (
        <form onSubmit={e => { e.preventDefault(); onSubmit({ patientName, patientCase, answers }); }}
              className="space-y-5">

          <div>
            <div className="section-step">Étape 02</div>
            <div className="section-title">Entretien clinique</div>
            <div className="section-sub">Répondez aux 5 questions de l'agent diagnostique.</div>
          </div>

          {/* Progression questions */}
          <div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(filledAnswers / 5) * 100}%` }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.65rem", color: "#334155", marginTop: "4px" }}>
              <span>{filledAnswers} / 5 réponses</span>
              <span>{Math.round((filledAnswers / 5) * 100)}%</span>
            </div>
          </div>

          {/* Patient tag */}
          <div>
            <span className="patient-tag">👤 {patientName}</span>
          </div>

          {/* Questions */}
          <div className="space-y-4">
            {questions.map((q, i) => (
              <div key={i} className="question-card fade-in" style={{ animationDelay: `${i * 0.06}s` }}>
                <div className="q-num">{i + 1}</div>
                <div className="q-body">
                  <p className="q-text">{q}</p>
                  <textarea
                    className="field-textarea"
                    rows={2}
                    placeholder="Votre réponse…"
                    value={answers[i]}
                    onChange={e => setAnswer(i, e.target.value)}
                    required
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="btn-row">
            <button type="button" className="btn btn-ghost" onClick={() => setStep("case")}>
              ← Retour
            </button>
            <div style={{ marginLeft: "auto" }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || answers.some(a => !a.trim())}
              >
                {loading ? <><Spinner /> Analyse…</> : <>Lancer l'analyse →</>}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default PatientForm;