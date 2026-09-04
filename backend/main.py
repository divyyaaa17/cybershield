from datetime import datetime
from typing import Optional
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from database.storage import Storage
from utils.model_service import ModelService
from utils.security import hash_password, verify_password

storage, models = Storage(), ModelService()

def init_app():
    try:
        if not storage.find_one("admins", {"email": "admin@cybershield.com"}):
            storage.insert("admins", {"name": "CyberShield Admin", "email": "admin@cybershield.com", "password_hash": hash_password("admin123"), "role": "admin"})
        models.load_or_train()
    except Exception as e:
        print(f"Init error: {e}")

init_app()

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_app()
    yield

app = FastAPI(title="CyberShield API", version="1.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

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
    user_id: Optional[str] = "guest"
    message: Optional[str] = None
    text: Optional[str] = None
    model: Optional[str] = None

class BatchPredictRequest(BaseModel):
    texts: list[str]
    model: Optional[str] = None
    user_id: Optional[str] = "guest"

class ReportRequest(BaseModel):
    user_id: str
    history_id: str

class ProfileUpdateRequest(BaseModel):
    name: str
    email: str

def role_col(role: str) -> str:
    if role.lower() not in {"user", "admin"}: raise HTTPException(400, "Invalid role.")
    return "admins" if role.lower() == "admin" else "users"

def pub_acc(acc: dict) -> dict:
    return {k: acc[k] for k in ["id", "name", "email", "role"] if k in acc} | {"created_at": acc.get("created_at")}

@app.get("/health")
def health(): return {"status": "ready" if models.ready else "training", "models_ready": models.ready, "models_trained": models.ready, "database": "mongodb" if storage.mongo else "json"}

@app.post("/auth/signup")
def signup(b: SignupRequest):
    col = role_col(b.role)
    if storage.find_one(col, {"email": b.email.lower()}): raise HTTPException(409, "Email registered.")
    acc = storage.insert(col, {"name": b.name, "email": b.email.lower(), "password_hash": hash_password(b.password), "role": b.role.lower()})
    storage.insert("activity", {"user_id": acc["id"], "activity": "signup", "role": acc["role"]})
    return {"message": "Signup successful", "account": pub_acc(acc)}

@app.post("/auth/login")
def login(b: LoginRequest):
    col = role_col(b.role)
    acc = storage.find_one(col, {"email": b.email.lower()})
    if not acc or not verify_password(b.password, acc["password_hash"]): raise HTTPException(401, "Invalid login details.")
    storage.insert("login_records", {"user_id": acc["id"], "email": acc["email"], "role": acc["role"], "login_time": datetime.now().isoformat(timespec="seconds")})
    storage.insert("activity", {"user_id": acc["id"], "activity": "login", "role": acc["role"]})
    return {"message": "Login successful", "account": pub_acc(acc)}

def record_log(uid: str, text: str, res: dict):
    h = storage.insert("prediction_history", {"user_id": uid, "message": text, "prediction": res["prediction"], "toxicity_score": res["toxicity_score"], "action": res["action"], "model": res["model"], "best_algorithm": res["best_algorithm"]})
    if res["prediction"] == "Toxic":
        storage.insert("toxic_logs", {"user_id": uid, "message": text, "toxicity_score": res["toxicity_score"], "action": res["action"]})
    storage.insert("activity", {"user_id": uid, "activity": f"message {res['action'].lower()}"})
    return h["id"]

@app.post("/predict")
def predict(b: PredictRequest):
    msg = b.message or b.text
    if not msg or not msg.strip(): raise HTTPException(400, "Message empty.")
    if not models.ready:
        models.load_or_train()
    try:
        res = models.predict(msg, b.model)
        return {**res, "history_id": record_log(b.user_id, msg, res)}
    except ValueError as e: raise HTTPException(400, str(e))

@app.post("/predict/batch")
def predict_batch(b: BatchPredictRequest):
    if not models.ready:
        models.load_or_train()
    try:
        return {"results": [{**res, "history_id": record_log(b.user_id, t, res)} for t in b.texts if t.strip() for res in [models.predict(t, b.model)]]}
    except ValueError as e: raise HTTPException(400, str(e))

@app.get("/models/comparison")
def model_comparison():
    return {"comparison": list(models.metrics.values()), "best_model_key": models.best_model, "best_algorithm": models.metrics[models.best_model]["algorithm"], "explanation": "This model performs best because it provides higher F1-score and better classification of toxic comments."}

@app.get("/models/metrics")
def model_metrics():
    return {"status": "ready" if models.ready else "training", "metrics": {k: {"name": v["algorithm"], "accuracy": v["accuracy"], "f1_weighted": v["f1_score"], "precision_toxic": v["precision"], "recall_toxic": v["recall"]} for k, v in models.metrics.items()}}

@app.get("/dataset/stats")
def dataset_stats(): return models.dataset_info

@app.get("/history/{user_id}")
def get_history(user_id: str): return {"history": list(reversed(storage.find("prediction_history", {"user_id": user_id})))}

@app.delete("/history/{user_id}")
def clear_history(user_id: str): return {"message": "History cleared", "deleted": storage.delete_many("prediction_history", {"user_id": user_id})}

@app.put("/users/{user_id}")
def update_profile(user_id: str, b: ProfileUpdateRequest):
    acc = storage.update_one("users", {"id": user_id}, {"name": b.name, "email": b.email.lower()})
    if not acc: raise HTTPException(404, "User not found.")
    storage.insert("activity", {"user_id": user_id, "activity": "profile updated", "role": "user"})
    return {"message": "Profile updated", "account": pub_acc(acc)}

@app.post("/reports")
def create_report(b: ReportRequest):
    row = storage.find_one("prediction_history", {"id": b.history_id, "user_id": b.user_id})
    if not row: raise HTTPException(404, "Record not found.")
    return {"report": storage.insert("reports", {"user_id": b.user_id, "history_id": b.history_id, "message": row["message"], "toxicity_score": row["toxicity_score"], "prediction": row["prediction"], "action": row["action"], "model_comparison": list(models.metrics.values()), "best_algorithm": models.metrics[models.best_model]["algorithm"]})}

@app.get("/reports/{user_id}")
def get_reports(user_id: str): return {"reports": list(reversed(storage.find("reports", {"user_id": user_id})))}

@app.get("/admin/dashboard")
def admin_dashboard():
    u, l, t, h, a = storage.find("users"), storage.find("login_records"), storage.find("toxic_logs"), storage.find("prediction_history"), storage.find("activity")
    return {
        "total_users": len(u), "users_logged_in": len({r.get("user_id") for r in l if r.get("role") == "user"}), "total_logins": len(l), "toxic_messages_detected": len(t),
        "detection_statistics": {"allow": sum(1 for r in h if r.get("action") == "Allow"), "warn": sum(1 for r in h if r.get("action") == "Warn"), "block": sum(1 for r in h if r.get("action") == "Block"), "total": len(h)},
        "users": u, "recent_toxic_messages": list(reversed(t))[:20], "user_searches": list(reversed(h))[:30], "recent_activity": list(reversed(a))[:30],
        "model_comparison": list(models.metrics.values()), "best_algorithm": models.metrics[models.best_model]["algorithm"]
    }

# ---------------------------------------------------------------------------
# Static Frontend Serving (Enables direct access at http://localhost:8000/)
# ---------------------------------------------------------------------------
frontend_dir = Path(__file__).resolve().parents[1] / "frontend"

if frontend_dir.exists():
    if (frontend_dir / "css").exists():
        app.mount("/css", StaticFiles(directory=str(frontend_dir / "css")), name="css")
    if (frontend_dir / "js").exists():
        app.mount("/js", StaticFiles(directory=str(frontend_dir / "js")), name="js")

    @app.get("/")
    def serve_root():
        index_file = frontend_dir / "index.html"
        return FileResponse(str(index_file)) if index_file.exists() else {"app": "CyberShield", "status": "ready"}

    @app.get("/{page_name}.html")
    def serve_html_page(page_name: str):
        target = frontend_dir / f"{page_name}.html"
        if target.exists():
            return FileResponse(str(target))
        raise HTTPException(404, "Page not found")
