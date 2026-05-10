from datetime import datetime
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database.storage import Storage
from utils.model_service import ModelService
from utils.security import hash_password, verify_password

app = FastAPI(title="CyberShield API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

storage = Storage()
models = ModelService()


class SignupRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str = "user"


class LoginRequest(BaseModel):
    email: str
    password: str
    role: str = "user"


class PredictRequest(BaseModel):
    user_id: str
    message: str
    model: Optional[str] = None


class ReportRequest(BaseModel):
    user_id: str
    history_id: str


class ProfileUpdateRequest(BaseModel):
    name: str
    email: str


def collection_for_role(role: str) -> str:
    role = role.lower()
    if role not in {"user", "admin"}:
        raise HTTPException(status_code=400, detail="Role must be user or admin.")
    return "admins" if role == "admin" else "users"


def public_account(account: dict) -> dict:
    return {
        "id": account["id"],
        "name": account["name"],
        "email": account["email"],
        "role": account["role"],
        "created_at": account.get("created_at"),
    }


def ensure_default_admin() -> None:
    if storage.find_one("admins", {"email": "admin@cybershield.com"}):
        return
    storage.insert("admins", {
        "name": "CyberShield Admin",
        "email": "admin@cybershield.com",
        "password_hash": hash_password("admin123"),
        "role": "admin",
    })


@app.on_event("startup")
def startup() -> None:
    ensure_default_admin()
    models.load_or_train()


@app.get("/")
def root():
    return {
        "app": "CyberShield",
        "tagline": "Detect Harmful Words Before They Hurt.",
        "status": "ready" if models.ready else "training",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "ok", "models_ready": models.ready, "database": "mongodb" if storage.mongo else "json"}


@app.post("/auth/signup")
def signup(body: SignupRequest):
    collection = collection_for_role(body.role)
    if storage.find_one(collection, {"email": body.email.lower()}):
        raise HTTPException(status_code=409, detail="Email is already registered.")
    account = storage.insert(collection, {
        "name": body.name,
        "email": body.email.lower(),
        "password_hash": hash_password(body.password),
        "role": body.role.lower(),
    })
    storage.insert("activity", {"user_id": account["id"], "activity": "signup", "role": account["role"]})
    return {"message": "Signup successful", "account": public_account(account)}


@app.post("/auth/login")
def login(body: LoginRequest):
    collection = collection_for_role(body.role)
    account = storage.find_one(collection, {"email": body.email.lower()})
    if not account or not verify_password(body.password, account["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid login details.")
    storage.insert("login_records", {
        "user_id": account["id"],
        "email": account["email"],
        "role": account["role"],
        "login_time": datetime.now().isoformat(timespec="seconds"),
    })
    storage.insert("activity", {"user_id": account["id"], "activity": "login", "role": account["role"]})
    return {"message": "Login successful", "account": public_account(account)}


@app.post("/predict")
def predict(body: PredictRequest):
    if not body.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    try:
        result = models.predict(body.message, body.model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    history = storage.insert("prediction_history", {
        "user_id": body.user_id,
        "message": body.message,
        "prediction": result["prediction"],
        "toxicity_score": result["toxicity_score"],
        "action": result["action"],
        "model": result["model"],
        "best_algorithm": result["best_algorithm"],
    })
    if result["prediction"] == "Toxic":
        storage.insert("toxic_logs", {
            "user_id": body.user_id,
            "message": body.message,
            "toxicity_score": result["toxicity_score"],
            "action": result["action"],
        })
    storage.insert("activity", {"user_id": body.user_id, "activity": f"message {result['action'].lower()}"})
    return {**result, "history_id": history["id"]}


@app.get("/models/comparison")
def model_comparison():
    return {
        "comparison": list(models.metrics.values()),
        "best_model_key": models.best_model,
        "best_algorithm": models.metrics[models.best_model]["algorithm"],
        "explanation": "This model performs best because it provides higher F1-score and better classification of toxic comments.",
    }


@app.get("/dataset/stats")
def dataset_stats():
    return models.dataset_info


@app.get("/history/{user_id}")
def history(user_id: str):
    rows = storage.find("prediction_history", {"user_id": user_id})
    return {"history": list(reversed(rows))}


@app.put("/users/{user_id}")
def update_profile(user_id: str, body: ProfileUpdateRequest):
    account = storage.update_one("users", {"id": user_id}, {
        "name": body.name,
        "email": body.email.lower(),
    })
    if not account:
        raise HTTPException(status_code=404, detail="User not found.")
    storage.insert("activity", {"user_id": user_id, "activity": "profile updated", "role": "user"})
    return {"message": "Profile updated", "account": public_account(account)}


@app.delete("/history/{user_id}")
def clear_history(user_id: str):
    count = storage.delete_many("prediction_history", {"user_id": user_id})
    return {"message": "History cleared", "deleted": count}


@app.post("/reports")
def create_report(body: ReportRequest):
    row = storage.find_one("prediction_history", {"id": body.history_id, "user_id": body.user_id})
    if not row:
        raise HTTPException(status_code=404, detail="History record not found.")
    report = storage.insert("reports", {
        "user_id": body.user_id,
        "history_id": body.history_id,
        "message": row["message"],
        "toxicity_score": row["toxicity_score"],
        "prediction": row["prediction"],
        "action": row["action"],
        "model_comparison": list(models.metrics.values()),
        "best_algorithm": models.metrics[models.best_model]["algorithm"],
    })
    return {"report": report}


@app.get("/reports/{user_id}")
def reports(user_id: str):
    return {"reports": list(reversed(storage.find("reports", {"user_id": user_id})))}


@app.get("/admin/dashboard")
def admin_dashboard():
    users = storage.find("users")
    login_records = storage.find("login_records")
    toxic_logs = storage.find("toxic_logs")
    history_rows = storage.find("prediction_history")
    activity = storage.find("activity")
    users_logged_in = len({row.get("user_id") for row in login_records if row.get("role") == "user"})
    allow = sum(1 for row in history_rows if row.get("action") == "Allow")
    warn = sum(1 for row in history_rows if row.get("action") == "Warn")
    block = sum(1 for row in history_rows if row.get("action") == "Block")
    return {
        "total_users": len(users),
        "users_logged_in": users_logged_in,
        "total_logins": len(login_records),
        "toxic_messages_detected": len(toxic_logs),
        "detection_statistics": {"allow": allow, "warn": warn, "block": block, "total": len(history_rows)},
        "users": users,
        "recent_toxic_messages": list(reversed(toxic_logs))[:20],
        "user_searches": list(reversed(history_rows))[:30],
        "recent_activity": list(reversed(activity))[:30],
        "model_comparison": list(models.metrics.values()),
        "best_algorithm": models.metrics[models.best_model]["algorithm"],
    }
