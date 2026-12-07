import os
import hmac
import hashlib
import math
import secrets
from datetime import datetime, date, timedelta, timezone
from typing import List, Optional, Any, Dict, Literal
import jwt
import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import FastAPI, HTTPException, Query, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ============================================================================
# КОНФИГУРАЦИЯ И ПОДКЛЮЧЕНИЕ К POSTGRESQL
# ============================================================================

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/bashkir_platform",
)
JWT_SECRET = os.getenv("JWT_SECRET", "bashkir-platform-super-secret-key-2026")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_DAYS = 14

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"

app = FastAPI(
    title="Башҡорт Теле — REST API",
    description="Fullstack REST API (FastAPI + PostgreSQL 16 + JWT Auth + Рейтинг + SM-2).",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_conn():
    return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)


# ============================================================================
# БЕЗОПАСНОСТЬ: ХЭШИРОВАНИЕ ПАРОЛЕЙ (PBKDF2-SHA256) И JWT-ТОКЕНЫ
# ============================================================================

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)
    return f"pbkdf2_sha256${salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, salt_hex, hash_hex = stored_hash.split("$")
        if algo != "pbkdf2_sha256":
            return False
        salt = bytes.fromhex(salt_hex)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100_000)
        return hmac.compare_digest(dk.hex(), hash_hex)
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRE_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def get_current_user_id(authorization: Optional[str] = Header(default=None)) -> str:
    """Извлекает user_id из JWT-токена. Если токен не передан — возвращает гостевой профиль."""
    if not authorization or not authorization.startswith("Bearer "):
        return DEFAULT_USER_ID
    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return str(payload["sub"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Срок действия сессии истёк. Войдите снова.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Некорректный токен авторизации.")


# ============================================================================
# БИЗНЕС-ЛОГИКА: НОРМАЛИЗАЦИЯ БАШКИРСКОГО АЛФАВИТА, SM-2 И ДОСТИЖЕНИЯ
# ============================================================================

BASHKIR_NORM_MAP = str.maketrans({
    "ә": "а", "ө": "о", "ү": "у", "ғ": "г",
    "ҡ": "к", "ң": "н", "ҙ": "з", "ҫ": "с", "һ": "х",
})


def normalize_bashkir(text: str) -> str:
    return text.lower().strip().translate(BASHKIR_NORM_MAP)


def calculate_sm2(
    is_correct: bool,
    response_time_ms: int,
    attempts_count: int,
    correct_count: int,
    incorrect_count: int,
    ease_factor: float,
    interval_days: int,
) -> Dict[str, Any]:
    new_attempts = attempts_count + 1
    now = datetime.now(timezone.utc)

    if not is_correct:
        new_correct = correct_count
        new_incorrect = incorrect_count + 1
        new_ef = max(1.30, round(ease_factor - 0.20, 2))
        new_interval = 0
        status = "review"
    else:
        new_correct = correct_count + 1
        new_incorrect = incorrect_count
        if response_time_ms < 4000:
            q = 5
        elif response_time_ms < 8000:
            q = 4
        else:
            q = 3

        delta_ef = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
        new_ef = max(1.30, round(ease_factor + delta_ef, 2))

        if interval_days == 0:
            new_interval = 1
        elif interval_days == 1:
            new_interval = 3
        else:
            new_interval = max(1, round(interval_days * new_ef))

        status = "mastered" if new_interval >= 7 else "learning"

    next_review = now + timedelta(days=new_interval)
    return {
        "attempts_count": new_attempts,
        "correct_count": new_correct,
        "incorrect_count": new_incorrect,
        "ease_factor": new_ef,
        "interval_days": new_interval,
        "last_reviewed_at": now,
        "next_review_at": next_review,
        "status": status,
    }


def calculate_urgency(review: Dict[str, Any]) -> float:
    now = datetime.now(timezone.utc)
    next_rev = review["next_review_at"]
    if next_rev.tzinfo is None:
        next_rev = next_rev.replace(tzinfo=timezone.utc)

    overdue_days = (now - next_rev).total_seconds() / 86400.0
    attempts = max(1, int(review["attempts_count"]))
    error_rate = float(review["incorrect_count"]) / attempts
    ef = float(review["ease_factor"])
    return round(2.0 * overdue_days + 10.0 * error_rate + (3.0 - ef), 4)


def update_user_xp_and_streak(cur, user_id: str, xp_delta: int):
    cur.execute("SELECT xp, streak_days, last_active_date FROM users WHERE id = %s", (user_id,))
    user = cur.fetchone()
    if not user:
        return

    today = date.today()
    last_date = user["last_active_date"]
    streak = user["streak_days"]

    if last_date is not None:
        diff_days = (today - last_date).days
        if diff_days == 1:
            streak += 1
        elif diff_days > 1:
            streak = 1

    new_xp = max(0, int(user["xp"]) + xp_delta)
    new_level = (new_xp // 100) + 1

    cur.execute(
        """
        UPDATE users
        SET xp = %s, level = %s, streak_days = %s, last_active_date = %s
        WHERE id = %s
        """,
        (new_xp, new_level, streak, today, user_id),
    )


def compute_unlocked_achievement_ids(
    xp: int, learned_words_count: int, streak_days: int, completed_games_count: int
) -> list[str]:
    rules = [
        ("ach-words-5", learned_words_count >= 5),
        ("ach-words-15", learned_words_count >= 15),
        ("ach-words-30", learned_words_count >= 30),
        ("ach-words-50", learned_words_count >= 50),
        ("ach-xp-150", xp >= 150),
        ("ach-xp-500", xp >= 500),
        ("ach-xp-1200", xp >= 1200),
        ("ach-xp-2500", xp >= 2500),
        ("ach-games-1", completed_games_count >= 1),
        ("ach-games-5", completed_games_count >= 5),
        ("ach-games-12", completed_games_count >= 12),
        ("ach-games-20", completed_games_count >= 20),
        ("ach-streak-3", streak_days >= 3),
        ("ach-streak-7", streak_days >= 7),
        ("ach-streak-14", streak_days >= 14),
        ("ach-streak-30", streak_days >= 30),
    ]
    return [ach_id for ach_id, ok in rules if ok]

def build_profile_response(cur, user_id: str) -> Dict[str, Any]:
    cur.execute("SELECT * FROM users WHERE id = %s", (user_id,))
    user = cur.fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    cur.execute("SELECT word_id FROM user_favorites WHERE user_id = %s", (user_id,))
    favorites = [r["word_id"] for r in cur.fetchall()]

    cur.execute(
        "SELECT lesson_id, game_level_id, story_id FROM user_completions WHERE user_id = %s",
        (user_id,),
    )
    completions = cur.fetchall()
    completed_lessons = [c["lesson_id"] for c in completions if c["lesson_id"]]
    completed_levels = [c["game_level_id"] for c in completions if c["game_level_id"]]
    completed_stories = [c["story_id"] for c in completions if c["story_id"]]

    cur.execute(
        "SELECT word_id FROM word_reviews WHERE user_id = %s AND correct_count > 0",
        (user_id,),
    )
    learned_words = [r["word_id"] for r in cur.fetchall()]

    unlocked_ids = compute_unlocked_achievement_ids(
        user["xp"], len(learned_words), user["streak_days"], len(completed_levels)
    )

    return {
        "id": str(user["id"]),
        "name": user["name"],
        "email": user["email"],
        "level": user["level"],
        "xp": user["xp"],
        "streakDays": user["streak_days"],
        "lastActiveDate": str(user["last_active_date"]),
        "favoriteWordIds": favorites,
        "learnedWordIds": learned_words,
        "completedLessonIds": completed_lessons,
        "completedGameLevelIds": completed_levels,
        "completedStoryIds": completed_stories,
        "unlockedAchievementIds": unlocked_ids,
    }

def get_level_from_xp(xp: int) -> int:
    safe_xp = max(0, int(xp))
    level = int(math.isqrt(safe_xp // 50 + 1))
    while 50 * level * (level + 2) <= safe_xp:
        level += 1
    while level > 1 and 50 * (level - 1) * (level + 1) > safe_xp:
        level -= 1
    return level


# ============================================================================
# PYDANTIC-СХЕМЫ ЗАПРОСОВ
# ============================================================================

class RegisterPayload(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginPayload(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class AttemptCreate(BaseModel):
    wordId: Optional[str] = None
    lessonId: Optional[str] = None
    gameLevelId: Optional[str] = None
    storyId: Optional[str] = None
    exerciseType: str = Field(..., min_length=2, max_length=32)
    userAnswer: str = Field(default="")
    isCorrect: bool
    responseTimeMs: int = Field(..., ge=0, le=600000)


class CompletionCreate(BaseModel):
    targetType: str = Field(..., pattern="^(lesson|game_level|story)$")
    targetId: str = Field(..., min_length=1, max_length=32)


class ProfileUpdate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)


# ============================================================================
# ЭНДПОИНТЫ: СИСТЕМА И АУТЕНТИФИКАЦИЯ
# ============================================================================

@app.get("/api/health", tags=["Система"])
def health_check():
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) AS words_count FROM words")
                row = cur.fetchone()
        return {"status": "ok", "database": "connected", "wordsCount": row["words_count"]}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}")


@app.post("/api/auth/register", tags=["Аутентификация"])
def register_user(payload: RegisterPayload):
    """Регистрация нового пользователя с хэшированием пароля и выдачей JWT."""
    email_clean = payload.email.strip().lower()
    if "@" not in email_clean or "." not in email_clean.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Введите корректный адрес электронной почты")

    pw_hash = hash_password(payload.password)
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM users WHERE LOWER(email) = %s", (email_clean,))
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="Пользователь с таким email уже зарегистрирован")

            cur.execute(
                """
                INSERT INTO users (name, email, password_hash, level, xp, streak_days, last_active_date)
                VALUES (%s, %s, %s, 1, 0, 1, CURRENT_DATE)
                RETURNING id
                """,
                (payload.name.strip(), email_clean, pw_hash),
            )
            new_id = str(cur.fetchone()["id"])
            profile = build_profile_response(cur, new_id)
        conn.commit()

    token = create_access_token(new_id, email_clean)
    return {"accessToken": token, "tokenType": "bearer", "profile": profile}


@app.post("/api/auth/login", tags=["Аутентификация"])
def login_user(payload: LoginPayload):
    """Авторизация по email и паролю с выдачей JWT-токена."""
    email_clean = payload.email.strip().lower()
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id, email, password_hash FROM users WHERE LOWER(email) = %s", (email_clean,))
            user = cur.fetchone()
            if not user or not verify_password(payload.password, user["password_hash"]):
                raise HTTPException(status_code=401, detail="Неверный email или пароль")

            user_id = str(user["id"])
            update_user_xp_and_streak(cur, user_id, 0)
            profile = build_profile_response(cur, user_id)
        conn.commit()

    token = create_access_token(user_id, user["email"])
    return {"accessToken": token, "tokenType": "bearer", "profile": profile}


# ============================================================================
# ЭНДПОИНТЫ: РЕЙТИНГ ПОЛЬЗОВАТЕЛЕЙ (ПО УРОВНЮ/XP И ПО СТРАЙКУ)
# ============================================================================

@app.get("/api/leaderboard", tags=["Рейтинг"])
def get_leaderboard(
    sort_by: Literal["level", "streak"] = Query(default="level"),
    limit: int = Query(default=20, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
):
    """
    Таблица лидеров платформы:
    - sort_by=level  -> сортировка по XP и уровню (активность и прогресс)
    - sort_by=streak -> сортировка по длине непрерывной серии дней (страйку)
    """
    order_clause = (
        "u.xp DESC, u.level DESC, u.streak_days DESC"
        if sort_by == "level"
        else "u.streak_days DESC, u.xp DESC, u.level DESC"
    )

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f"""
                SELECT
                    u.id,
                    u.name,
                    u.level,
                    u.xp,
                    u.streak_days,
                    COUNT(DISTINCT wr.word_id) FILTER (WHERE wr.correct_count > 0) AS learned_words_count,
                    COUNT(DISTINCT uc.lesson_id) AS completed_lessons_count
                FROM users u
                LEFT JOIN word_reviews wr ON wr.user_id = u.id
                LEFT JOIN user_completions uc ON uc.user_id = u.id
                GROUP BY u.id
                ORDER BY {order_clause}, u.created_at ASC
                LIMIT %s
                """,
                (limit,),
            )
            rows = cur.fetchall()

    items = []
    current_user_rank = None
    for idx, r in enumerate(rows, start=1):
        is_me = str(r["id"]) == user_id
        if is_me:
            current_user_rank = idx
        items.append({
            "rank": idx,
            "userId": str(r["id"]),
            "name": r["name"],
            "level": r["level"],
            "xp": r["xp"],
            "streakDays": r["streak_days"],
            "learnedWordsCount": int(r["learned_words_count"]),
            "completedLessonsCount": int(r["completed_lessons_count"]),
            "isCurrentUser": is_me,
        })

    return {
        "sortBy": sort_by,
        "currentUserRank": current_user_rank,
        "totalParticipants": len(items),
        "items": items,
    }


# ============================================================================
# ЭНДПОИНТЫ: ПРОФИЛЬ
# ============================================================================

@app.get("/api/profile", tags=["Профиль"])
def get_profile(user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            return build_profile_response(cur, user_id)


@app.patch("/api/profile", tags=["Профиль"])
def update_profile(payload: ProfileUpdate, user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE users SET name = %s WHERE id = %s RETURNING id, name",
                (payload.name.strip(), user_id),
            )
            row = cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Пользователь не найден")
        conn.commit()
    return {"id": str(row["id"]), "name": row["name"]}


@app.post("/api/profile/reset", tags=["Профиль"])
def reset_profile(user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM attempts WHERE user_id = %s", (user_id,))
            cur.execute("DELETE FROM word_reviews WHERE user_id = %s", (user_id,))
            cur.execute("DELETE FROM user_favorites WHERE user_id = %s", (user_id,))
            cur.execute("DELETE FROM user_completions WHERE user_id = %s", (user_id,))
            cur.execute(
                """
                UPDATE users
                SET level = 1, xp = 0, streak_days = 1, last_active_date = CURRENT_DATE
                WHERE id = %s
                """,
                (user_id,),
            )
        conn.commit()
    return {"status": "reset_complete"}


# ============================================================================
# ЭНДПОИНТЫ: ОБУЧЕНИЕ, ИГРЫ, ИСТОРИИ, СЛОВАРЬ
# ============================================================================

@app.get("/api/lessons", tags=["Обучение"])
def get_lessons(
    topic: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT l.*,
                       COALESCE(
                           ARRAY_AGG(lw.word_id ORDER BY lw.word_id) FILTER (WHERE lw.word_id IS NOT NULL),
                           '{}'
                       ) AS word_ids
                FROM lessons l
                LEFT JOIN lesson_words lw ON lw.lesson_id = l.id
                GROUP BY l.id
                ORDER BY l.id
                """
            )
            rows = cur.fetchall()

    result = []
    search_norm = q.lower().strip() if q else ""
    for r in rows:
        if topic and r["topic"] != topic:
            continue
        if difficulty and r["difficulty"] != difficulty:
            continue
        if search_norm and (
            search_norm not in r["title"].lower()
            and search_norm not in r["description"].lower()
            and search_norm not in r["topic_label"].lower()
        ):
            continue

        result.append({
            "id": r["id"],
            "title": r["title"],
            "topic": r["topic"],
            "topicLabel": r["topic_label"],
            "difficulty": r["difficulty"],
            "description": r["description"],
            "xpReward": r["xp_reward"],
            "wordIds": r["word_ids"],
            "exercises": r["exercises"],
        })
    return result


@app.get("/api/lessons/{lesson_id}", tags=["Обучение"])
def get_lesson_by_id(lesson_id: str):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM lessons WHERE id = %s", (lesson_id,))
            lesson = cur.fetchone()
            if not lesson:
                raise HTTPException(status_code=404, detail="Урок не найден")

            cur.execute(
                """
                SELECT w.*
                FROM words w
                JOIN lesson_words lw ON lw.word_id = w.id
                WHERE lw.lesson_id = %s
                ORDER BY w.id
                """,
                (lesson_id,),
            )
            words = cur.fetchall()

    return {
        "lesson": {
            "id": lesson["id"],
            "title": lesson["title"],
            "topic": lesson["topic"],
            "topicLabel": lesson["topic_label"],
            "difficulty": lesson["difficulty"],
            "description": lesson["description"],
            "xpReward": lesson["xp_reward"],
            "wordIds": [w["id"] for w in words],
            "exercises": lesson["exercises"],
        },
        "words": [
            {
                "id": w["id"],
                "bashkir": w["bashkir"],
                "russian": w["russian"],
                "transcription": w["transcription"],
                "exampleBashkir": w["example_bashkir"],
                "exampleRussian": w["example_russian"],
                "topic": w["topic"],
                "difficulty": w["difficulty"],
            }
            for w in words
        ],
    }


@app.get("/api/games/levels", tags=["Игры"])
def get_game_levels():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM game_levels ORDER BY level_number ASC")
            rows = cur.fetchall()

    return [
        {
            "id": r["id"],
            "levelNumber": r["level_number"],
            "title": r["title"],
            "topicLabel": r["topic_label"],
            "gameType": r["game_type"],
            "targetWordId": r["target_word_id"],
            "requiredXpToUnlock": r["required_xp_to_unlock"],
            "xpReward": r["xp_reward"],
            "config": r["config"],
        }
        for r in rows
    ]


@app.get("/api/stories", tags=["Мини-истории"])
def get_stories():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM stories ORDER BY id ASC")
            rows = cur.fetchall()

    return [
        {
            "id": r["id"],
            "title": r["title"],
            "topicLabel": r["topic_label"],
            "difficulty": r["difficulty"],
            "bashkirText": r["bashkir_text"],
            "russianTranslation": r["russian_translation"],
            "vocabularyMap": r["vocabulary_map"],
            "questions": r["questions"],
            "xpReward": r["xp_reward"],
        }
        for r in rows
    ]


@app.get("/api/stories/{story_id}", tags=["Мини-истории"])
def get_story_by_id(story_id: str):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM stories WHERE id = %s", (story_id,))
            r = cur.fetchone()
            if not r:
                raise HTTPException(status_code=404, detail="История не найдена")

    return {
        "id": r["id"],
        "title": r["title"],
        "topicLabel": r["topic_label"],
        "difficulty": r["difficulty"],
        "bashkirText": r["bashkir_text"],
        "russianTranslation": r["russian_translation"],
        "vocabularyMap": r["vocabulary_map"],
        "questions": r["questions"],
        "xpReward": r["xp_reward"],
    }


@app.get("/api/dictionary", tags=["Словарь"])
def search_dictionary(q: Optional[str] = Query(default=None)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            if q and q.strip():
                raw = f"%{q.strip().lower()}%"
                norm = f"%{normalize_bashkir(q)}%"
                cur.execute(
                    """
                    SELECT * FROM words
                    WHERE LOWER(bashkir) LIKE %s
                       OR LOWER(russian) LIKE %s
                       OR bashkir_normalized LIKE %s
                    ORDER BY id
                    """,
                    (raw, raw, norm),
                )
            else:
                cur.execute("SELECT * FROM words ORDER BY id")
            rows = cur.fetchall()

    return [
        {
            "id": w["id"],
            "bashkir": w["bashkir"],
            "russian": w["russian"],
            "transcription": w["transcription"],
            "exampleBashkir": w["example_bashkir"],
            "exampleRussian": w["example_russian"],
            "topic": w["topic"],
            "difficulty": w["difficulty"],
        }
        for w in rows
    ]


@app.get("/api/dictionary/{word_id}", tags=["Словарь"])
def get_word_detail(word_id: str, user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM words WHERE id = %s", (word_id,))
            w = cur.fetchone()
            if not w:
                raise HTTPException(status_code=404, detail="Слово не найдено")

            cur.execute(
                "SELECT * FROM word_reviews WHERE user_id = %s AND word_id = %s",
                (user_id, word_id),
            )
            review = cur.fetchone()

            cur.execute(
                "SELECT 1 FROM user_favorites WHERE user_id = %s AND word_id = %s",
                (user_id, word_id),
            )
            is_favorite = cur.fetchone() is not None

    return {
        "word": {
            "id": w["id"],
            "bashkir": w["bashkir"],
            "russian": w["russian"],
            "transcription": w["transcription"],
            "exampleBashkir": w["example_bashkir"],
            "exampleRussian": w["example_russian"],
            "topic": w["topic"],
            "difficulty": w["difficulty"],
        },
        "isFavorite": is_favorite,
        "review": {
            "wordId": word_id,
            "attemptsCount": review["attempts_count"],
            "correctCount": review["correct_count"],
            "incorrectCount": review["incorrect_count"],
            "easeFactor": float(review["ease_factor"]),
            "intervalDays": review["interval_days"],
            "lastReviewedAt": review["last_reviewed_at"].isoformat(),
            "nextReviewAt": review["next_review_at"].isoformat(),
            "status": review["status"],
        } if review else None,
    }


@app.post("/api/favorites/{word_id}", tags=["Словарь"])
def toggle_favorite(word_id: str, user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM words WHERE id = %s", (word_id,))
            if not cur.fetchone():
                raise HTTPException(status_code=404, detail="Слово не найдено")

            cur.execute(
                "SELECT 1 FROM user_favorites WHERE user_id = %s AND word_id = %s",
                (user_id, word_id),
            )
            exists = cur.fetchone() is not None

            if exists:
                cur.execute(
                    "DELETE FROM user_favorites WHERE user_id = %s AND word_id = %s",
                    (user_id, word_id),
                )
                is_fav = False
            else:
                cur.execute(
                    "INSERT INTO user_favorites (user_id, word_id) VALUES (%s, %s)",
                    (user_id, word_id),
                )
                is_fav = True
        conn.commit()
    return {"wordId": word_id, "isFavorite": is_fav}


@app.post("/api/words/{word_id}/learn", tags=["Словарь"])
def mark_word_learned(word_id: str, user_id: str = Depends(get_current_user_id)):
    """Отметка слова как изученного (+10 XP и инициализация записи SM-2)."""
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 FROM words WHERE id = %s", (word_id,))
            if not cur.fetchone():
                raise HTTPException(status_code=404, detail="Слово не найдено")

            cur.execute(
                "SELECT correct_count FROM word_reviews WHERE user_id = %s AND word_id = %s",
                (user_id, word_id),
            )
            existing = cur.fetchone()
            xp_awarded = 0
            if not existing or existing["correct_count"] == 0:
                cur.execute(
                    """
                    INSERT INTO word_reviews (
                        user_id, word_id, attempts_count, correct_count, incorrect_count,
                        ease_factor, interval_days, last_reviewed_at, next_review_at, status
                    )
                    VALUES (%s, %s, 1, 1, 0, 2.50, 1, NOW(), NOW() + INTERVAL '1 day', 'learning')
                    ON CONFLICT (user_id, word_id) DO UPDATE SET
                        attempts_count = word_reviews.attempts_count + 1,
                        correct_count = GREATEST(word_reviews.correct_count, 1),
                        status = 'learning'
                    """,
                    (user_id, word_id),
                )
                update_user_xp_and_streak(cur, user_id, 10)
                xp_awarded = 10
        conn.commit()
    return {"wordId": word_id, "xpAwarded": xp_awarded}


@app.post("/api/attempts", tags=["Аналитика и SM-2"])
def record_attempt(payload: AttemptCreate, user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO attempts (
                    user_id, word_id, lesson_id, game_level_id, story_id,
                    exercise_type, user_answer, is_correct, response_time_ms
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, created_at
                """,
                (
                    user_id,
                    payload.wordId,
                    payload.lessonId,
                    payload.gameLevelId,
                    payload.storyId,
                    payload.exerciseType,
                    payload.userAnswer,
                    payload.isCorrect,
                    payload.responseTimeMs,
                ),
            )
            attempt_row = cur.fetchone()

            updated_review = None
            if payload.wordId:
                cur.execute(
                    "SELECT * FROM word_reviews WHERE user_id = %s AND word_id = %s",
                    (user_id, payload.wordId),
                )
                existing = cur.fetchone()
                sm2 = calculate_sm2(
                    is_correct=payload.isCorrect,
                    response_time_ms=payload.responseTimeMs,
                    attempts_count=existing["attempts_count"] if existing else 0,
                    correct_count=existing["correct_count"] if existing else 0,
                    incorrect_count=existing["incorrect_count"] if existing else 0,
                    ease_factor=float(existing["ease_factor"]) if existing else 2.50,
                    interval_days=existing["interval_days"] if existing else 0,
                )

                cur.execute(
                    """
                    INSERT INTO word_reviews (
                        user_id, word_id, attempts_count, correct_count, incorrect_count,
                        ease_factor, interval_days, last_reviewed_at, next_review_at, status
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (user_id, word_id) DO UPDATE SET
                        attempts_count = EXCLUDED.attempts_count,
                        correct_count = EXCLUDED.correct_count,
                        incorrect_count = EXCLUDED.incorrect_count,
                        ease_factor = EXCLUDED.ease_factor,
                        interval_days = EXCLUDED.interval_days,
                        last_reviewed_at = EXCLUDED.last_reviewed_at,
                        next_review_at = EXCLUDED.next_review_at,
                        status = EXCLUDED.status
                    """,
                    (
                        user_id,
                        payload.wordId,
                        sm2["attempts_count"],
                        sm2["correct_count"],
                        sm2["incorrect_count"],
                        sm2["ease_factor"],
                        sm2["interval_days"],
                        sm2["last_reviewed_at"],
                        sm2["next_review_at"],
                        sm2["status"],
                    ),
                )
                updated_review = {
                    "wordId": payload.wordId,
                    "easeFactor": sm2["ease_factor"],
                    "intervalDays": sm2["interval_days"],
                    "status": sm2["status"],
                    "nextReviewAt": sm2["next_review_at"].isoformat(),
                }

            if payload.isCorrect:
                update_user_xp_and_streak(cur, user_id, 10)

        conn.commit()

    return {
        "attemptId": str(attempt_row["id"]),
        "createdAt": attempt_row["created_at"].isoformat(),
        "review": updated_review,
    }

@app.post("/api/complete", tags=["Обучение"])
def mark_completed(payload: CompletionCreate, user_id: str = Depends(get_current_user_id)):
    column_map = {
        "lesson": ("lesson_id", "lessons"),
        "game_level": ("game_level_id", "game_levels"),
        "story": ("story_id", "stories"),
    }
    col_name, table_name = column_map[payload.targetType]

    with get_conn() as conn:
        with conn.cursor() as cur:
            if payload.targetType == "game_level":
                cur.execute(
                    "SELECT xp_reward, target_word_id FROM game_levels WHERE id = %s",
                    (payload.targetId,),
                )
            else:
                cur.execute(
                    f"SELECT xp_reward FROM {table_name} WHERE id = %s",
                    (payload.targetId,),
                )

            target = cur.fetchone()
            if not target:
                raise HTTPException(status_code=404, detail="Сущность не найдена")

            cur.execute(
                f"SELECT 1 FROM user_completions WHERE user_id = %s AND {col_name} = %s",
                (user_id, payload.targetId),
            )
            already_completed = cur.fetchone() is not None

            xp_awarded = 0
            if not already_completed:
                cur.execute(
                    f"INSERT INTO user_completions (user_id, {col_name}) VALUES (%s, %s)",
                    (user_id, payload.targetId),
                )
                xp_awarded = int(target["xp_reward"])
                update_user_xp_and_streak(cur, user_id, xp_awarded)

            # Добавляем связанные слова в word_reviews для повторения (SM-2) и learnedWordIds
            word_ids_to_review = []
            if payload.targetType == "lesson":
                cur.execute(
                    "SELECT word_id FROM lesson_words WHERE lesson_id = %s",
                    (payload.targetId,),
                )
                word_ids_to_review = [r["word_id"] for r in cur.fetchall()]
            elif payload.targetType == "game_level" and target.get("target_word_id"):
                word_ids_to_review = [target["target_word_id"]]

            for word_id in word_ids_to_review:
                cur.execute(
                    """
                    INSERT INTO word_reviews (
                        user_id, word_id, attempts_count, correct_count, incorrect_count,
                        ease_factor, interval_days, last_reviewed_at, next_review_at, status
                    )
                    VALUES (%s, %s, 1, 1, 0, 2.5, 1, NOW(), NOW(), 'learning')
                    ON CONFLICT (user_id, word_id) DO UPDATE
                    SET
                        attempts_count = GREATEST(word_reviews.attempts_count, 1),
                        correct_count = GREATEST(word_reviews.correct_count, 1),
                        last_reviewed_at = NOW()
                    """,
                    (user_id, word_id),
                )

            updated_profile = build_profile_response(cur, user_id)
        conn.commit()

    return {
        "targetType": payload.targetType,
        "targetId": payload.targetId,
        "alreadyCompleted": already_completed,
        "xpAwarded": xp_awarded,
        "profile": updated_profile,
    }


@app.get("/api/recommendations", tags=["Аналитика и SM-2"])
def get_recommendations(
    limit: int = Query(default=6, ge=1, le=20),
    user_id: str = Depends(get_current_user_id),
):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT wr.*, w.bashkir, w.russian, w.transcription,
                       w.example_bashkir, w.example_russian, w.topic, w.difficulty
                FROM word_reviews wr
                JOIN words w ON w.id = wr.word_id
                WHERE wr.user_id = %s
                """,
                (user_id,),
            )
            rows = cur.fetchall()

    scored = []
    for r in rows:
        urgency = calculate_urgency(r)
        scored.append({
            "word": {
                "id": r["word_id"],
                "bashkir": r["bashkir"],
                "russian": r["russian"],
                "transcription": r["transcription"],
                "exampleBashkir": r["example_bashkir"],
                "exampleRussian": r["example_russian"],
                "topic": r["topic"],
                "difficulty": r["difficulty"],
            },
            "review": {
                "wordId": r["word_id"],
                "attemptsCount": r["attempts_count"],
                "correctCount": r["correct_count"],
                "incorrectCount": r["incorrect_count"],
                "easeFactor": float(r["ease_factor"]),
                "intervalDays": r["interval_days"],
                "lastReviewedAt": r["last_reviewed_at"].isoformat(),
                "nextReviewAt": r["next_review_at"].isoformat(),
                "status": r["status"],
            },
            "urgency": urgency,
        })

    scored.sort(key=lambda item: item["urgency"], reverse=True)
    return scored[:limit]


@app.get("/api/statistics", tags=["Аналитика и SM-2"])
def get_statistics(user_id: str = Depends(get_current_user_id)):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    COUNT(*) AS total_attempts,
                    COALESCE(SUM(CASE WHEN is_correct THEN 1 ELSE 0 END), 0) AS correct_attempts,
                    COALESCE(AVG(response_time_ms), 0) AS avg_response_ms
                FROM attempts
                WHERE user_id = %s
                """,
                (user_id,),
            )
            summary = cur.fetchone()

            cur.execute(
                """
                SELECT a.id, a.word_id, w.bashkir, a.exercise_type, a.user_answer,
                       a.is_correct, a.response_time_ms, a.created_at
                FROM attempts a
                LEFT JOIN words w ON w.id = a.word_id
                WHERE a.user_id = %s
                ORDER BY a.created_at DESC
                LIMIT 12
                """,
                (user_id,),
            )
            recent = cur.fetchall()

    total = int(summary["total_attempts"])
    correct = int(summary["correct_attempts"])
    accuracy = round((correct / total) * 100, 1) if total > 0 else 0.0

    return {
        "totalAttempts": total,
        "correctAttempts": correct,
        "accuracyPercent": accuracy,
        "avgResponseTimeMs": round(float(summary["avg_response_ms"])),
        "recentAttempts": [
            {
                "id": str(r["id"]),
                "wordId": r["word_id"],
                "bashkir": r["bashkir"],
                "exerciseType": r["exercise_type"],
                "userAnswer": r["user_answer"],
                "isCorrect": r["is_correct"],
                "responseTimeMs": r["response_time_ms"],
                "createdAt": r["created_at"].isoformat(),
            }
            for r in recent
        ],
    }
