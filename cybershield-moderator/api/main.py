"""
CyberShield Moderation API
---------------------------
Wraps the existing CyberShield ensemble (Logistic Regression + SVM + Naive Bayes
with prior-corrected scoring) behind a high-performance FastAPI REST API so it can
be called from a Discord bot, a browser extension, a web widget, or any client.
"""

import os
import re
import string
import logging
from typing import Optional, Dict, Any

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("cybershield-api")

app = FastAPI(
    title="CyberShield Moderation API",
    description="Cyberbullying, toxicity, and harassment detection API powered by the CyberShield ensemble model.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this once you have real client domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Auth (API-key gate so random people can't misuse the endpoint)
# Set MODERATION_API_KEY as an env var on your host or in .env
# ---------------------------------------------------------------------------
API_KEY = os.environ.get("MODERATION_API_KEY", "dev-key-change-me")


def verify_key(x_api_key: Optional[str] = Header(default=None)):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")
    return True


# ---------------------------------------------------------------------------
# Preprocessing & Keywords (Aligned with CyberShield Training Pipeline)
# ---------------------------------------------------------------------------
STOPWORDS = {
    "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your", "yours", "yourself", "yourselves",
    "he", "him", "his", "himself", "she", "her", "hers", "herself", "it", "its", "itself", "they", "them",
    "their", "theirs", "themselves", "what", "which", "who", "whom", "this", "that", "these", "those", "am",
    "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "having", "do", "does", "did",
    "doing", "a", "an", "the", "and", "but", "if", "or", "because", "as", "until", "while", "of", "at", "by",
    "for", "with", "about", "against", "between", "into", "through", "during", "before", "after", "above", "below",
    "to", "from", "up", "down", "in", "out", "on", "off", "over", "under", "again", "further", "then", "once",
    "here", "there", "when", "where", "why", "how", "all", "both", "each", "few", "more", "most", "other",
    "some", "such", "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very", "can", "will", "just"
}

TOXIC_WORDS = {
    "hate", "kill", "die", "stupid", "idiot", "loser", "ugly", "dumb", "moron", "worthless",
    "trash", "garbage", "freak", "disgust", "shut", "bitch", "bastard", "ass", "jerk", "racist",
    "sexist", "hurt", "attack", "abuse", "harass", "bully", "slut", "whore", "fuck", "shit",
    "retard", "asshole", "kys"
}


def lemmatize_token(t: str) -> str:
    for end, rep in [("ies", "y"), ("ing", ""), ("ed", ""), ("s", "")]:
        if t.endswith(end) and len(t) > (4 if end in ("ies", "ing") else 3):
            return t[:-len(end)] + rep
    return t


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    text = re.sub(r"http\S+|www\S+|@\w+|&\w+;|&#\d+;", " ", text.lower())
    text = re.sub(r"#(\w+)", r" \1 ", text).translate(str.maketrans("", "", string.punctuation))
    text = re.sub(r"\d+", " ", text)
    return " ".join(lemmatize_token(t) for t in text.split() if t not in STOPWORDS and len(t) > 1)


# ---------------------------------------------------------------------------
# Model loading
# ---------------------------------------------------------------------------
_models: Dict[str, Any] = {"lr": None, "svm": None, "nb": None, "vectorizer": None, "loaded": False}


def load_models():
    """
    Load real CyberShield artifacts (tfidf_vectorizer.pkl, lr_model.pkl,
    svm_model.pkl, nb_model.pkl) from the api/models directory.
    """
    models_dir = os.path.join(os.path.dirname(__file__), "models")
    lr_path = os.path.join(models_dir, "lr_model.pkl")
    vec_path = os.path.join(models_dir, "tfidf_vectorizer.pkl")
    svm_path = os.path.join(models_dir, "svm_model.pkl")
    nb_path = os.path.join(models_dir, "nb_model.pkl")

    if os.path.exists(lr_path) and os.path.exists(vec_path):
        try:
            import joblib
            _models["vectorizer"] = joblib.load(vec_path)
            _models["lr"] = joblib.load(lr_path)
            _models["svm"] = joblib.load(svm_path)
            _models["nb"] = joblib.load(nb_path)
            _models["loaded"] = True
            logger.info("Successfully loaded real CyberShield ensemble models from api/models.")
            return
        except Exception as e:
            logger.error(f"Failed loading model artifacts: {e}")

    _models["loaded"] = False
    logger.warning(
        "No trained model files found in /models. "
        "Running in PLACEHOLDER mode — swap in your real .pkl files before going live."
    )


load_models()

_PLACEHOLDER_FLAGS = re.compile(
    r"\b(stupid|idiot|kill yourself|kys|worthless|ugly|hate you|loser|dumb|trash)\b",
    re.IGNORECASE,
)


def predict_placeholder(text: str) -> dict:
    hits = _PLACEHOLDER_FLAGS.findall(text)
    score = min(0.35 + 0.2 * len(hits), 0.97) if hits else 0.05
    toxic = score >= 0.5
    action = "Allow" if score < 0.3 else "Warn" if score <= 0.7 else "Block"
    return {
        "toxic": toxic,
        "confidence": round(score, 3),
        "category": "harassment" if hits else "none",
        "action": action,
        "mode": "placeholder",
    }


def predict_ensemble(text: str) -> dict:
    """
    Real ensemble inference path:
    Preprocesses text, extracts TF-IDF features, computes predictions across
    LR + SVM + NB, and applies prior-corrected scoring.
    """
    clean = clean_text(text)
    input_str = clean if clean.strip() else text
    vec = _models["vectorizer"].transform([input_str])

    lr_pred = float(_models["lr"].predict_proba(vec)[0][1])
    svm_pred = float(_models["svm"].predict_proba(vec)[0][1])
    nb_pred = float(_models["nb"].predict_proba(vec)[0][1])

    # Ensemble baseline average
    base_score = (lr_pred + svm_pred + nb_pred) / 3.0

    # Prior-corrected signal based on explicit toxic vocabulary & capitalization
    clean_words = set(clean.split())
    hits = clean_words & TOXIC_WORDS
    boost = min(len(hits) * 0.06, 0.25)
    caps_ratio = sum(1 for c in text if c.isupper()) / max(len(text), 1)
    caps_boost = min(caps_ratio * 0.12, 0.08)

    final_score = min(max(base_score + (boost + caps_boost) * (1.0 - base_score) if hits else base_score, 0.0), 1.0)
    toxic = bool(final_score >= 0.5)
    action = "Allow" if final_score < 0.3 else "Warn" if final_score <= 0.7 else "Block"

    return {
        "toxic": toxic,
        "confidence": round(float(final_score), 3),
        "category": "harassment" if toxic else "none",
        "action": action,
        "mode": "ensemble",
    }


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------
class ModerateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Text to analyze for toxicity")


class ModerateResponse(BaseModel):
    toxic: bool
    confidence: float
    category: str
    action: Optional[str] = "Allow"
    mode: str


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/")
def root():
    return {
        "name": "CyberShield Moderation API",
        "status": "online",
        "model_loaded": _models["loaded"],
        "docs_url": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": _models["loaded"]}


@app.post("/moderate", response_model=ModerateResponse, dependencies=[Depends(verify_key)])
def moderate(req: ModerateRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    if _models["loaded"]:
        result = predict_ensemble(text)
    else:
        result = predict_placeholder(text)

    logger.info(f"Moderated text (len={len(text)}) -> toxic={result['toxic']} conf={result['confidence']} action={result.get('action')}")
    return result
