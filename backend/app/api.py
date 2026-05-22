from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any, Optional, List
from fastapi.encoders import jsonable_encoder
import uuid
import asyncio
import time

# Importations de votre structure
from app.graph import medical_graph
from app.state import MedicalState
from app.nodes.diagnostic_agent import QUESTIONS as DIAGNOSTIC_QUESTIONS
import logging

logger = logging.getLogger("backend.api")

app = FastAPI()

# --- AJOUT DU SUPPORT CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Permet toutes les origines pour le développement
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Stockage des états de graphe par thread_id
active_consultations: Dict[str, Any] = {}

class StartConsultationRequest(BaseModel):
    # Matches the frontend payload: may include an existing `thread_id`
    thread_id: Optional[str] = None
    patient_name: str
    patient_case: str
    answers: Optional[List[str]] = []


class ResumeConsultationRequest(BaseModel):
    # Matches the frontend payload for physician review
    thread_id: str
    physician_treatment: Optional[str] = None
    physician_notes: Optional[str] = None

@app.post("/sessions/start")
async def start_session():
    logger.info("/sessions/start called")
    thread_id = str(uuid.uuid4())
    initial_state = MedicalState(
        messages=[], 
        next="diagnostic_agent", 
        question_count=0, 
        interim_care="", 
        diagnostic_summary="", 
        physician_treatment="", 
        final_report=""
    )
    # Do not invoke the full graph synchronously here (it may be long-running or loop)
    # Store the initial state and return the diagnostic questions so the frontend can proceed.
    active_consultations[thread_id] = jsonable_encoder(initial_state)
    logger.info(f"session created {thread_id}")
    return {
        "thread_id": thread_id,
        "status": "session started",
        "questions": DIAGNOSTIC_QUESTIONS,
        "current_state": jsonable_encoder(initial_state),
    }

@app.post("/consultation/start")
async def start_consultation(request: StartConsultationRequest):
    # Use provided thread_id if present (frontend starts consultations within a session)
    thread_id = request.thread_id or str(uuid.uuid4())

    # Build an initial message from the provided patient fields
    combined = f"Patient: {request.patient_name}\nCase: {request.patient_case}\nAnswers: {request.answers or []}"
    # If the frontend already sent answers, set question_count accordingly
    provided_answers = request.answers or []
    initial_state = MedicalState(
        messages=[("human", combined)],
        next="diagnostic_agent",
        question_count=len(provided_answers),
        interim_care="",
        diagnostic_summary="",
        physician_treatment="",
        final_report="",
        patient_answers=provided_answers,
    )
    # provide thread_id to the graph config so langgraph's Checkpointer has required keys
    try:
        logger.info(f"Scheduling background graph invoke for thread {thread_id} (start)")

        async def run_graph_in_bg(tid, state):
            try:
                t0 = time.time()
                res = await asyncio.to_thread(medical_graph.invoke, state, {"thread_id": tid, "recursion_limit": 20000})
                active_consultations[tid] = res
                logger.info(f"Background graph invoke completed for thread {tid} in {time.time()-t0:.2f}s")
            except Exception as e:
                logger.exception("Background graph invocation failed for thread %s", tid)

        # Store initial state immediately and kick off background processing
        active_consultations[thread_id] = jsonable_encoder(initial_state)
        asyncio.create_task(run_graph_in_bg(thread_id, initial_state))
    except Exception as e:
        logger.exception("Graph invocation failed")
        raise HTTPException(status_code=500, detail=f"Graph invocation failed: {e}")
    return {
        "thread_id": thread_id, 
        "current_state": jsonable_encoder(active_consultations[thread_id]),
        "processing": True
    }

@app.post("/consultation/resume")
async def resume_consultation(request: ResumeConsultationRequest):
    if request.thread_id not in active_consultations:
        raise HTTPException(status_code=404, detail="Consultation non trouvée")

    current_state = active_consultations[request.thread_id]

    # Store physician treatment and notes into the state and messages
    if request.physician_treatment is not None:
        current_state["physician_treatment"] = request.physician_treatment

    if request.physician_notes is not None:
        msgs = current_state.get("messages", [])
        msgs.append(("physician", request.physician_notes))
        current_state["messages"] = msgs

    # Invoquer le graphe avec le nouvel état (pass the existing thread id so the checkpointer can identify this invocation)
    try:
        logger.info(f"Invoking graph for thread {request.thread_id} (resume)")
        t0 = time.time()
        result = await asyncio.to_thread(medical_graph.invoke, current_state, {"thread_id": request.thread_id, "recursion_limit": 20000})
        active_consultations[request.thread_id] = result
        logger.info(f"Graph invoke completed for thread {request.thread_id} in {time.time()-t0:.2f}s")
    except Exception as e:
        logger.exception("Graph invocation failed")
        raise HTTPException(status_code=500, detail=f"Graph invocation failed: {e}")
    return {
        "thread_id": request.thread_id, 
        "current_state": jsonable_encoder(active_consultations[request.thread_id])
    }

@app.get("/consultation/{thread_id}")
async def get_consultation_state(thread_id: str):
    if thread_id not in active_consultations:
        raise HTTPException(status_code=404, detail="Consultation non trouvée")
    return {
        "thread_id": thread_id, 
        "current_state": jsonable_encoder(active_consultations[thread_id])
    }

@app.get("/consultation/{thread_id}/report")
async def get_consultation_report(thread_id: str):
    if thread_id not in active_consultations:
        raise HTTPException(status_code=404, detail="Consultation non trouvée")
    
    state = active_consultations[thread_id]
    final_report = state.get("final_report")
    
    if not final_report:
        raise HTTPException(status_code=404, detail="Le rapport final n'est pas encore généré")
        
    return {"thread_id": thread_id, "final_report": final_report}


@app.get("/health")
async def health_check():
    """Lightweight health endpoint to verify server responsiveness without invoking the graph."""
    logger.info("/health called")
    return {"status": "ok"}
