from langchain_core.tools import tool

@tool
def ask_patient(question: str) -> str:
    """Pose une question au patient et retourne la réponse."""
    # En production, cette réponse vient du frontend via l'état
    return f"Question posée : {question}"

@tool
def collect_patient_answers(answers: list[str]) -> str:
    """Collecte et formate les réponses du patient pour analyse."""
    formatted = "\n".join([f"Q{i+1}: {a}" for i, a in enumerate(answers)])
    return f"Réponses patient collectées:\n{formatted}"