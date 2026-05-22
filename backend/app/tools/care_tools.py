from langchain_core.tools import tool

@tool
def recommend_interim_care(symptoms_summary: str) -> str:
    """
    Génère une recommandation intermédiaire prudente basée sur les symptômes.
    Ne remplace pas l'avis médical.
    """
    recommendations = [
        "Repos et hydratation suffisante",
        "Surveiller l'évolution des symptômes",
        "Consulter rapidement en cas d'aggravation",
        "Éviter l'automédication sans avis médical",
    ]
    base = "\n".join(f"- {r}" for r in recommendations)
    return (
        f"Recommandation intermédiaire générale (non définitive) :\n{base}\n\n"
        f"⚠️ Ce système ne remplace pas une consultation médicale."
    )