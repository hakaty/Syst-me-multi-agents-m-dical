from fastapi import FastAPI
from pydantic import BaseModel
import json, os

app = FastAPI(title="Medical MCP Server")

with open(os.path.join(os.path.dirname(__file__), "data/symptoms_db.json")) as f:
    SYMPTOMS_DB = json.load(f)

class SymptomRequest(BaseModel):
    symptom: str

class RedFlagRequest(BaseModel):
    symptoms: list[str]

@app.post("/tools/symptom_lookup")
def symptom_lookup(req: SymptomRequest):
    info = SYMPTOMS_DB.get(req.symptom.lower(), {
        "description": "Symptôme non trouvé dans la base",
        "common_causes": [],
        "severity": "unknown"
    })
    return {"symptom": req.symptom, "info": info}

@app.post("/tools/red_flag_check")
def red_flag_check(req: RedFlagRequest):
    red_flags = ["douleur thoracique", "difficulté respiratoire", "perte de conscience",
                 "paralysie", "confusion", "vomissements de sang"]
    found = [s for s in req.symptoms if any(rf in s.lower() for rf in red_flags)]
    return {
        "has_red_flags": len(found) > 0,
        "red_flags_found": found,
        "recommendation": "Consultation urgente recommandée" if found else "Pas de red flag détecté"
    }

from fastapi import FastAPI
from pydantic import BaseModel
import json, os

app = FastAPI(title="Medical MCP Server")

with open(os.path.join(os.path.dirname(__file__), "data/symptoms_db.json")) as f:
    SYMPTOMS_DB = json.load(f)

class SymptomRequest(BaseModel):
    symptom: str

class RedFlagRequest(BaseModel):
    symptoms: list[str]

@app.post("/tools/symptom_lookup")
def symptom_lookup(req: SymptomRequest):
    info = SYMPTOMS_DB.get(req.symptom.lower(), {
        "description": "Symptôme non trouvé dans la base",
        "common_causes": [],
        "severity": "unknown"
    })
    return {"symptom": req.symptom, "info": info}

@app.post("/tools/red_flag_check")
def red_flag_check(req: RedFlagRequest):
    red_flags = ["douleur thoracique", "difficulté respiratoire", "perte de conscience",
                 "paralysie", "confusion", "vomissements de sang"]
    found = [s for s in req.symptoms if any(rf in s.lower() for rf in red_flags)]
    return {
        "has_red_flags": len(found) > 0,
        "red_flags_found": found,
        "recommendation": "Consultation urgente recommandée" if found else "Pas de red flag détecté"
    }