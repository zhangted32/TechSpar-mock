#!/usr/bin/env python3
"""Recalculate topic mastery scores using exponential decay algorithm."""

import json
import sys
from pathlib import Path

PROFILE_PATH = Path(__file__).parent.parent / "data" / "users" / "a60a0cda" / "profile" / "profile.json"

# Exponential decay: half-life of 5 sessions
DECAY_FACTOR = 0.5 ** (1 / 5)  # ~0.87055


def recalculate_mastery(scores):
    """Recalculate mastery score using exponential decay."""
    if not scores:
        return None
    
    score = 0.0
    for i, s in enumerate(scores):
        # Convert 0-10 to 0-100
        s_100 = s * 10
        # First session: weight = 1.0
        # Subsequent sessions: weight = 1 - DECAY_FACTOR^i
        if i == 0:
            weight = 1.0
        else:
            weight = 1 - DECAY_FACTOR ** i
        score = score * (1 - weight) + s_100 * weight
    
    return round(score, 1)


def main():
    if not PROFILE_PATH.exists():
        print(f"Profile not found: {PROFILE_PATH}")
        sys.exit(1)
    
    with open(PROFILE_PATH, "r", encoding="utf-8") as f:
        profile = json.load(f)
    
    print("=== 当前掌握度（重新计算前）===")
    for topic, mastery in profile.get("topic_mastery", {}).items():
        score = mastery.get("score", mastery.get("level", 0) * 20)
        print(f"{topic}: {score}/100")
    
    print()
    print("=== 历史分数记录 ===")
    history = profile.get("stats", {}).get("score_history", [])
    
    # Group scores by topic
    topic_scores = {}
    for h in history:
        topic = h.get("topic")
        if topic:
            topic_scores.setdefault(topic, []).append(h["avg_score"])
    
    for topic, scores in topic_scores.items():
        print(f"{topic}: {scores}")
    
    print()
    print("=== 重新计算后 ===")
    
    # Recalculate mastery
    for topic, scores in topic_scores.items():
        new_score = recalculate_mastery(scores)
        if new_score is not None:
            if topic not in profile.get("topic_mastery", {}):
                profile.setdefault("topic_mastery", {})[topic] = {}
            
            profile["topic_mastery"][topic]["score"] = new_score
            profile["topic_mastery"][topic]["session_count"] = len(scores)
            print(f"{topic}: {new_score}/100")
    
    # Save updated profile
    with open(PROFILE_PATH, "w", encoding="utf-8") as f:
        json.dump(profile, f, ensure_ascii=False, indent=2)
    
    print()
    print("✅ 掌握度评分已重新计算并保存！")


if __name__ == "__main__":
    main()
