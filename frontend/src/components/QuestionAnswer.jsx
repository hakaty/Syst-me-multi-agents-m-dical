export default function QuestionAnswer({ data }) {
  const { diagnostic_summary, interim_care } = data || {};

  return (
    <div className="space-y-5">

      <div>
        <div className="section-step">Étape 03</div>
        <div className="section-title">Synthèse diagnostique</div>
        <div className="section-sub">Réponse préliminaire issue de l'agent diagnostique.</div>
      </div>

      {/* Synthèse */}
      {diagnostic_summary ? (
        <div className="card card-teal">
          <div className="card-header">
            ⚕ Synthèse clinique
            <span className="badge-prelim">Préliminaire</span>
          </div>
          <div className="card-body">
            <p>{diagnostic_summary}</p>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <p style={{ color: "#334155" }}>Aucune synthèse disponible.</p>
          </div>
        </div>
      )}

      {/* Recommandation */}
      {interim_care && (
        <div className="card card-green">
          <div className="card-header">💊 Recommandation intermédiaire</div>
          <div className="card-body">
            <p>{interim_care}</p>
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="disclaimer-box">
        <span>⚠️</span>
        <span>Cette synthèse est préliminaire et ne remplace pas l'avis d'un médecin. Une validation humaine est requise avant toute décision clinique.</span>
      </div>

      {/* Copier */}
      <div className="btn-row">
        <button
          className="btn btn-ghost"
          onClick={() => navigator.clipboard.writeText(diagnostic_summary || "")}
        >
          📋 Copier la synthèse
        </button>
      </div>
    </div>
  );
}