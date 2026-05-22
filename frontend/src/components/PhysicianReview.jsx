import { useState } from "react";

export default function PhysicianReview({ data, onSubmit, loading }) {
  const [treatment, setTreatment] = useState("");
  const [notes, setNotes]         = useState("");

  const handleSubmit = e => {
    e.preventDefault();
    if (treatment.trim()) onSubmit({ physician_treatment: treatment, physician_notes: notes });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-5">
        <div>
          <div className="section-step violet">Étape 04</div>
          <div style={{display:"flex",alignItems:"center",gap:"0.75rem",flexWrap:"wrap"}}>
            <div className="section-title" style={{marginBottom:0}}>Revue du médecin traitant</div>
            <span className="hitl-badge">Human-in-the-Loop</span>
          </div>
          <div className="section-sub mt-1">
            Le workflow est suspendu. Examinez la synthèse et renseignez votre conduite à tenir.
          </div>
        </div>

        {data.diagnostic_summary && (
          <div className="card card-teal">
            <div className="card-header"><span>🩺</span> Synthèse reçue</div>
            <div className="card-body">
              <p className="clamp">{data.diagnostic_summary}</p>
            </div>
          </div>
        )}

        {data.interim_care && (
          <div className="card card-green">
            <div className="card-header"><span>💊</span> Recommandation intermédiaire système</div>
            <div className="card-body">
              <p className="clamp">{data.interim_care}</p>
            </div>
          </div>
        )}

        <div className="field-group">
          <label className="field-label violet">
            <span className="req">*</span>Traitement / Conduite à tenir
          </label>
          <textarea className="field-textarea violet" rows={4} required
                    placeholder="Ex : Paracétamol 1g/6h, repos 48h, réévaluation si fièvre > 39°C…"
                    value={treatment} onChange={e=>setTreatment(e.target.value)}/>
        </div>

        <div className="field-group">
          <label className="field-label">
            Observations complémentaires<span className="opt">(facultatif)</span>
          </label>
          <textarea className="field-textarea" rows={3}
                    placeholder="Examens complémentaires, orientations spécialisées…"
                    value={notes} onChange={e=>setNotes(e.target.value)}/>
        </div>

        <div className="btn-row right">
          <button type="submit" className="btn btn-violet"
                  disabled={loading||!treatment.trim()}>
            {loading
              ? <><span className="spinner"/> Génération du rapport…</>
              : <>Valider et générer le rapport →</>}
          </button>
        </div>
      </div>
    </form>
  );
}