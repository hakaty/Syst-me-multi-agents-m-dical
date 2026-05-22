import httpx

MCP_SERVER_URL = "http://localhost:8001"

async def get_symptom_info(symptom: str) -> dict:
    """Interroge le serveur MCP pour des informations sur un symptôme."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{MCP_SERVER_URL}/tools/symptom_lookup",
            json={"symptom": symptom}
        )
        return response.json()

async def get_red_flags(symptoms: list[str]) -> dict:
    """Vérifie les red flags via le serveur MCP."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{MCP_SERVER_URL}/tools/red_flag_check",
            json={"symptoms": symptoms}
        )
        return response.json()