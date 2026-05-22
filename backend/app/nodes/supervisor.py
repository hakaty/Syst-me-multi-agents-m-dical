"""
Supervisor node — orchestrates the workflow and decides next step.
Exports both supervisor_node (function) and Supervisor (alias) for compatibility.
"""
from app.state import MedicalState


def supervisor_node(state: MedicalState) -> MedicalState:
    """
    Deterministic routing supervisor — no LLM needed.
    Reads the current state and sets 'next' to the correct agent.
    """
    diagnostic_done = bool(state.get("diagnostic_summary"))
    physician_done  = bool(state.get("physician_treatment"))
    report_done     = bool(state.get("final_report"))

    if report_done:
        next_step = "FINISH"
    elif physician_done:
        next_step = "report_agent"
    elif diagnostic_done:
        next_step = "physician_review"
    else:
        next_step = "diagnostic_agent"

    return {**state, "next": next_step}


# Alias — some graph.py versions import `Supervisor` as a class name
Supervisor = supervisor_node