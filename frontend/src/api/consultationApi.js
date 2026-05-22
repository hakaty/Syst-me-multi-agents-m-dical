const BASE_URL = "http://localhost:8000";

export const api = {

  startSession: async () => {
    const res = await fetch(`${BASE_URL}/sessions/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error("Session failed");
    const data = await res.json();
    return {
      thread_id: data.thread_id,
      questions: [
        "Quels sont vos symptômes principaux ?",
        "Depuis combien de temps avez-vous ces symptômes ?",
        "Avez-vous de la fièvre ? Si oui, quelle température ?",
        "Avez-vous des antécédents médicaux ou des allergies ?",
        "Prenez-vous des médicaments actuellement ?",
      ],
    };
  },

  startConsultation: async ({ patient_name, patient_case, answers }) => {
    // Send patient info and answers in a single request so the backend can
    // initialize state with `patient_answers` and correct `question_count`.
    const res1 = await fetch(`${BASE_URL}/consultation/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patient_name,
        patient_case,
        answers,
      }),
    });

    if (!res1.ok) {
      const err = await res1.text();
      console.error("Start error:", err);
      throw new Error(`Start failed: ${err}`);
    }

    const data1 = await res1.json();
    const realThreadId = data1.thread_id;
    console.log("Thread ID from backend:", realThreadId);

    const cs = data1.current_state || {};
    return {
      thread_id: realThreadId,
      diagnostic_summary: cs.diagnostic_summary || "",
      interim_care: cs.interim_care || "",
      current_state: cs,
    };
  },

  getStatus: async (thread_id) => {
    const res = await fetch(`${BASE_URL}/consultation/${thread_id}`);
    if (!res.ok) {
      const err = await res.text();
      console.error('getStatus error', err);
      throw new Error('Status failed');
    }
    return res.json();
  },

  resumeConsultation: async ({ thread_id, physician_treatment, physician_notes }) => {
    const treatment = physician_notes
      ? `${physician_treatment}\n\nNotes complémentaires : ${physician_notes}`
      : physician_treatment;

    const res = await fetch(`${BASE_URL}/consultation/resume`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        thread_id,
        physician_treatment: treatment,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("Resume error:", err);
      throw new Error(`Resume failed: ${err}`);
    }

    const data = await res.json();
    return {
      final_report: data.final_report || data.message || "",
    };
  },

  getReport: async (thread_id) => {
    const res = await fetch(`${BASE_URL}/consultation/${thread_id}/report`);
    if (!res.ok) throw new Error("Report failed");
    return res.json();
  },

  getAllPatients: async () => {
    const res = await fetch(`${BASE_URL}/patients`);
    if (!res.ok) throw new Error("Patients failed");
    return res.json();
  },

  getPatient: async (thread_id) => {
    const res = await fetch(`${BASE_URL}/patients/${thread_id}`);
    if (!res.ok) throw new Error("Patient failed");
    return res.json();
  },
};