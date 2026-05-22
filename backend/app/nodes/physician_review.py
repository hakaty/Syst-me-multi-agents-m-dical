from langgraph.types import interrupt
from app.state import MedicalState
from langchain_core.messages import AIMessage

def physician_review_node(state: MedicalState) -> MedicalState:
    """
    Human-in-the-Loop : interruption pour le médecin traitant.
    Le médecin reçoit la synthèse et propose un traitement.
    """
    diagnostic_summary = state.get("diagnostic_summary", "")
    interim_care = state.get("interim_care", "")

    # Interruption LangGraph - attend la saisie du médecin
    physician_input = interrupt({
        "type": "physician_review",
        "diagnostic_summary": diagnostic_summary,
        "interim_care": interim_care,
        "instruction": "Veuillez saisir votre traitement ou conduite à tenir :",
    })

    physician_treatment = physician_input.get("treatment", "")
    messages = state.get("messages", [])

    new_message = AIMessage(
        content=f"✅ Traitement validé par le médecin :\n{physician_treatment}"
    )

    return {
        **state,
        "physician_treatment": physician_treatment,
        "messages": messages + [new_message],
    }