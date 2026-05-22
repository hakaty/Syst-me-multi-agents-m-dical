from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage
from app.state import MedicalState
import os


def report_agent_node(state: MedicalState) -> MedicalState:
    diagnostic_summary = state.get("diagnostic_summary", "")
    interim_care = state.get("interim_care", "")
    physician_treatment = state.get("physician_treatment", "")
    patient_answers = state.get("patient_answers", [])

    prompt = f"""Tu es un agent de génération de rapport clinique académique.

Génère un rapport final structuré avec les sections suivantes :
1. Résumé du cas patient
2. Synthèse clinique préliminaire
3. Recommandation intermédiaire
4. Traitement prescrit par le médecin
5. Conclusion

Données :
- Synthèse : {diagnostic_summary}
- Soins intermédiaires : {interim_care}
- Traitement médecin : {physician_treatment}

⚠️ Le rapport DOIT se terminer par : "Ce système ne remplace pas une consultation médicale."
"""

    # If no API key, return a fake final report for development/testing
    if not os.environ.get("OPENAI_API_KEY"):
        final_report = (
            "Rapport final (mode test)\n\n"
            f"Résumé : {diagnostic_summary}\n\n"
            f"Soins intermédiaires : {interim_care}\n\n"
            f"Traitement prescrit : {physician_treatment}\n\n"
            "Ce système ne remplace pas une consultation médicale."
        )
    else:
        llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
        response = llm.invoke([HumanMessage(content=prompt)])
        final_report = response.content

    messages = state.get("messages", [])
    new_message = AIMessage(content=f"📋 Rapport final généré :\n{final_report}")

    return {
        **state,
        "final_report": final_report,
        "messages": messages + [new_message],
    }