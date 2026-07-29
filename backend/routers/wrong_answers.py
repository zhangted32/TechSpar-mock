"""Wrong answer collection routes."""

import json

from fastapi import APIRouter, Depends, Query

from backend.auth import get_current_user
from backend.storage.sessions import get_session, list_sessions, STATUS_REVIEWED

router = APIRouter(prefix="/api")


@router.get("/wrong-answers")
async def get_wrong_answers(
    user_id: str = Depends(get_current_user),
    topic: str = Query(None, description="Filter by topic"),
    score_threshold: int = Query(6, description="Include answers with score <= this threshold"),
    limit: int = Query(20, description="Maximum number of wrong answers to return"),
    offset: int = Query(0, description="Offset for pagination"),
):
    """Get a list of wrong/poorly answered questions."""
    sessions_result = list_sessions(
        user_id=user_id,
        mode=None,
        topic=topic,
        limit=limit + offset,
        offset=0,
    )

    sessions = sessions_result.get("items", [])

    wrong_answers = []
    for session in sessions:
        session_full = get_session(session["session_id"], user_id=user_id)
        if not session_full:
            continue
        if session_full.get("status") != STATUS_REVIEWED:
            continue

        questions = session_full.get("questions", [])
        scores = session_full.get("scores", [])
        reference_answers = session_full.get("reference_answers", {})
        transcript = session_full.get("transcript", [])

        question_map = {q["id"]: q for q in questions}
        
        for score_item in scores:
            q_id = score_item.get("question_id")
            score = score_item.get("score", 10)
            
            if score > score_threshold:
                continue

            question = question_map.get(q_id)
            if not question:
                continue

            user_answer = ""
            for msg in transcript:
                if isinstance(msg, dict) and msg.get("question_id") == q_id and msg.get("role") == "user":
                    user_answer = msg.get("content", "")
                    break

            wrong_answers.append({
                "id": f"{session['session_id']}_{q_id}",
                "session_id": session["session_id"],
                "question_id": q_id,
                "topic": session.get("topic", ""),
                "question": question.get("question", ""),
                "difficulty": question.get("difficulty", 0),
                "focus_area": question.get("focus_area", ""),
                "category": question.get("category", ""),
                "user_answer": user_answer,
                "score": score,
                "raw_score": score_item.get("raw_score", score),
                "assessment": score_item.get("assessment", ""),
                "improvement": score_item.get("improvement", ""),
                "weak_point": score_item.get("weak_point"),
                "key_missing": score_item.get("key_missing", []),
                "reference_answer": reference_answers.get(str(q_id), ""),
                "created_at": session.get("created_at", ""),
            })

    wrong_answers.sort(key=lambda x: (x["score"], x["created_at"]), reverse=False)
    
    total = len(wrong_answers)
    paginated = wrong_answers[offset : offset + limit]

    return {
        "total": total,
        "items": paginated,
        "offset": offset,
        "limit": limit,
    }


@router.get("/wrong-answers/topics")
async def get_wrong_answer_topics(user_id: str = Depends(get_current_user)):
    """Get topics with wrong answers and counts."""
    sessions_result = list_sessions(
        user_id=user_id,
        mode=None,
        topic=None,
        limit=100,
        offset=0,
    )

    sessions = sessions_result.get("items", [])

    topic_counts = {}
    for session in sessions:
        session_full = get_session(session["session_id"], user_id=user_id)
        if not session_full:
            continue
        if session_full.get("status") != STATUS_REVIEWED:
            continue

        topic = session.get("topic")
        if not topic:
            continue
        scores = session_full.get("scores", [])
        wrong_count = sum(1 for s in scores if s.get("score", 10) <= 6)
        if wrong_count > 0:
            topic_counts[topic] = topic_counts.get(topic, 0) + wrong_count

    return [{"topic": t, "count": c} for t, c in sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)]
