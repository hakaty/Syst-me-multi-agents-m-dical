import { jsPDF } from "jspdf";

export default function FinalReport({ data, onReset }) {
  const { final_report, patient_name, patient_case, thread_id, diagnostic_summary, interim_care, physician_treatment } = data || {};

  // If backend didn't produce a final report, generate a structured template
  const generatedReport = `Rapport clinique final\n\n` +
    `1) Résumé du cas patient:\n` +
    `- Patient : ${patient_name || '—'}\n` +
    `${patient_case ? `- Cas : ${patient_case}\n` : ''}` +
    `\n` +
    `2) Synthèse clinique préliminaire:\n` +
    `${diagnostic_summary || 'Aucune synthèse disponible.'}\n\n` +
    `3) Recommandation intermédiaire:\n` +
    `${interim_care || 'Aucune recommandation fournie.'}\n\n` +
    `4) Traitement prescrit par le médecin:\n` +
    `${physician_treatment || '—'}\n\n` +
    `5) Conclusion:\n` +
    `Ce système ne remplace pas une consultation médicale.`;

  const reportContent = (final_report && final_report.trim()) ? final_report : generatedReport;

  const renderReport = text =>
    (text||"").split("\n").map((line,i) => {
      if (!line.trim()) return <div key={i} className="report-space"/>;
      const isTitle = /^#{1,3}\s/.test(line) || /^\*\*[^*]+\*\*\s*$/.test(line.trim())
        || (line.trim().toUpperCase()===line.trim() && line.trim().length>3 && line.trim().length<60)
        || /^\d\)\s/.test(line.trim());
      return isTitle
        ? <div key={i} className="report-section">{line.replace(/^#+\s/,"").replace(/\*\*/g,"")}</div>
        : <div key={i} className="report-line">{line.replace(/\*\*/g,"")}</div>;
    });

  const downloadPDF = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 40;
    const lineHeight = 14;
    const pageWidth = doc.internal.pageSize.getWidth();
    const usableWidth = pageWidth - margin * 2;

    const lines = reportContent.split('\n');
    let y = margin;
    doc.setFont('Times', 'Normal');
    doc.setFontSize(12);

    for (let i = 0; i < lines.length; i++) {
      const text = lines[i];
      const split = doc.splitTextToSize(text, usableWidth);
      for (let j = 0; j < split.length; j++) {
        if (y + lineHeight > doc.internal.pageSize.getHeight() - margin) {
          doc.addPage();
          y = margin;
        }
        doc.text(split[j], margin, y);
        y += lineHeight;
      }
    }

    const filename = `rapport_${(thread_id||'unknown').slice(0,8)}.pdf`;
    doc.save(filename);
  };

  return (
    <div className="space-y-5">
      <div className="report-header">
        <div>
          <div className="section-step green">Rapport final</div>
          <div className="section-title">Rapport clinique structuré</div>
        </div>
        <div className="report-meta">
          <div className="report-meta-label">Patient</div>
          <div className="report-meta-value">{patient_name||"—"}</div>
          <div className="report-meta-id">{thread_id?.slice(0,8)}…</div>
        </div>
      </div>

      <div className="card card-green">
        <div className="card-header"><span>📋</span> Contenu du rapport</div>
        <div className="report-scroll">{renderReport(reportContent)}</div>
      </div>

      <div className="disclaimer-box">
        <span>⚠️</span>
        <span>
          Ce système ne remplace pas une consultation médicale. Ce rapport est produit par un
          système d'orientation clinique préliminaire à titre académique uniquement.
          Toute décision médicale doit être prise par un professionnel de santé qualifié.
        </span>
      </div>

      <div className="btn-row">
        <button className="btn btn-ghost" onClick={()=>navigator.clipboard.writeText(reportContent)}>
          📋 Copier
        </button>
        <button className="btn btn-ghost" onClick={()=>window.print()}>
          🖨️ Imprimer
        </button>
        <button className="btn btn-ghost" onClick={downloadPDF}>
          ⤓ Télécharger (PDF)
        </button>
        <div style={{marginLeft:"auto"}}>
          <button className="btn btn-green" onClick={onReset}>
            Nouvelle consultation →
          </button>
        </div>
      </div>
    </div>
  );
}