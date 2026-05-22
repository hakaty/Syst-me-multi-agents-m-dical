from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
import os
from app.state import MedicalState
from app.tools.care_tools import recommend_interim_care
import asyncio
from app.tools.mcp_client import get_symptom_info, get_red_flags

# Instantiate the LLM lazily inside the node function to avoid requiring
# API credentials at import time.

QUESTIONS = [
    "Quels sont vos symptômes principaux ?",
    "Depuis combien de temps avez-vous ces symptômes ?",
    "Avez-vous de la fièvre ? Si oui, quelle température ?",
    "Avez-vous des antécédents médicaux ou des allergies ?",
    "Prenez-vous des médicaments actuellement ?",
]

def diagnostic_agent_node(state: MedicalState) -> MedicalState:
    # Development fallback: if no OPENAI_API_KEY, return deterministic test responses
    has_api_key = bool(os.environ.get("OPENAI_API_KEY"))
    if not has_api_key:
        question_count = state.get("question_count", 0)
        patient_answers = state.get("patient_answers", [])
        messages = state.get("messages", [])

        if question_count >= 5:
            # Produce fake summary and interim care for testing
            diagnostic_summary = "Synthèse factice : signes compatibles avec une infection virale bénigne."
            interim_care = "Repos, hydratation, paracétamol si fièvre >38°C."
            new_message = AIMessage(content=f"Synthèse clinique préliminaire :\n{diagnostic_summary}\n\n{interim_care}")
            return {
                **state,
                "diagnostic_summary": diagnostic_summary,
                "interim_care": interim_care,
                "messages": messages + [new_message],
                "question_count": question_count,
            }

        # Ask next question fallback (use module-level QUESTIONS)
        current_question = QUESTIONS[question_count]
        new_message = AIMessage(content=current_question)

        return {
            **state,
            "messages": messages + [new_message],
            "question_count": question_count,
        }

    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
    question_count = state.get("question_count", 0)
    patient_answers = state.get("patient_answers", [])
    messages = state.get("messages", [])

    # Si toutes les questions sont posées, générer la synthèse
    if question_count >= 5:
        answers_text = "\n".join(
            [f"Q: {QUESTIONS[i]}\nR: {patient_answers[i]}" 
             for i in range(min(5, len(patient_answers)))]
        )

        summary_prompt = f"""Tu es un agent de pré-analyse clinique académique.
Voici les réponses du patient :
{answers_text}

Génère une synthèse clinique préliminaire courte et prudente.
Rappelle que ce système ne remplace pas une consultation médicale."""

        response = llm.invoke([HumanMessage(content=summary_prompt)])
        diagnostic_summary = response.content

        # Recommandation intermédiaire
        interim_care = recommend_interim_care(answers_text)

        new_message = AIMessage(
            content=f"Synthèse clinique préliminaire :\n{diagnostic_summary}\n\n{interim_care}"
        )

        return {
            **state,
            "diagnostic_summary": diagnostic_summary,
            "interim_care": interim_care,
            "messages": messages + [new_message],
            "question_count": question_count,
        }

    # Poser la prochaine question
    current_question = QUESTIONS[question_count]
    new_message = AIMessage(content=current_question)

    return {
        **state,
        "messages": messages + [new_message],
        "question_count": question_count,  # incrémenté après réponse dans l'API
    }