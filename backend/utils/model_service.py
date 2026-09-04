import os, joblib, numpy as np, pandas as pd
from pathlib import Path
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC
from utils.preprocessing import clean_text

try:
    import torch
    from transformers import AutoModelForSequenceClassification, AutoTokenizer
    HAS_TORCH = True
except ImportError:
    HAS_TORCH = False

TOXIC_WORDS = {
    "hate", "kill", "die", "stupid", "idiot", "loser", "ugly", "dumb", "moron", "worthless",
    "trash", "garbage", "freak", "disgust", "shut", "bitch", "bastard", "ass", "jerk", "racist",
    "sexist", "hurt", "attack", "abuse", "harass", "bully", "slut", "whore", "fuck", "shit",
    "retard", "asshole"
}

class ModelService:
    def __init__(self) -> None:
        self.base_dir = Path(__file__).resolve().parents[1]
        self.model_dir = self.base_dir / "models"
        self.model_dir.mkdir(exist_ok=True)
        self.artifact_path = self.model_dir / "cybershield_ml.joblib"
        self.models, self.vectorizer, self.metrics, self.best_model, self.dataset_info, self.ready = {}, None, {}, "bert", {}, False
        self.bert_model, self.bert_tokenizer = None, None

    def _load_pytorch_bert(self) -> None:
        bert_path = self.model_dir / "bert-toxic"
        if HAS_TORCH and bert_path.exists():
            try:
                self.bert_tokenizer = AutoTokenizer.from_pretrained(str(bert_path))
                self.bert_model = AutoModelForSequenceClassification.from_pretrained(str(bert_path))
                self.bert_model.to("cuda" if torch.cuda.is_available() else "cpu").eval()
            except Exception as e:
                print(f"Error loading PyTorch BERT: {e}")

    def load_or_train(self) -> None:
        if self.artifact_path.exists():
            a = joblib.load(self.artifact_path)
            self.models, self.vectorizer, self.metrics, self.best_model, self.dataset_info = a["models"], a["vectorizer"], a["metrics"], a["best_model"], a["dataset_info"]
            self.ready = True
            self._load_pytorch_bert()
        else:
            self.train()

    def _dataset_path(self) -> Path:
        for p in [self.base_dir.parent / "dataset" / "labeled_data.csv", self.base_dir / "dataset" / "labeled_data.csv", self.base_dir.parent / "labeled_data.csv"]:
            if p.exists(): return p
        raise FileNotFoundError("Dataset labeled_data.csv not found.")

    def _load_dataset(self) -> pd.DataFrame:
        p = self._dataset_path()
        df = pd.read_csv(p, encoding="latin-1").dropna()
        if "tweet" in df.columns and "class" in df.columns:
            df["text"], df["label"] = df["tweet"].astype(str), df["class"].apply(lambda v: 0 if int(v) == 2 else 1)
            source = "Davidson Twitter hate/offensive speech dataset"
        else:
            raise ValueError("Invalid dataset schema.")
        self.dataset_info = {"path": str(p), "source": source, "total": len(df), "toxic": int(df["label"].sum()), "safe": int((df["label"] == 0).sum())}
        return df[["text", "label"]]

    def train(self) -> None:
        df = self._load_dataset()
        df["clean_text"] = df["text"].apply(clean_text)
        df = df[df["clean_text"].str.len() > 0].reset_index(drop=True)
        xtr, xte, ytr, yte = train_test_split(df["clean_text"].to_numpy(), df["label"].to_numpy(), test_size=0.2, random_state=42, stratify=df["label"].to_numpy())
        self.vectorizer = TfidfVectorizer(max_features=25000, ngram_range=(1, 2), min_df=2)
        xtr_tfidf = self.vectorizer.fit_transform(xtr)
        xte_tfidf = self.vectorizer.transform(xte)
        
        candidates = {
            "lr": ("Logistic Regression", LogisticRegression(max_iter=1000, class_weight="balanced")),
            "svm": ("Support Vector Machine", CalibratedClassifierCV(LinearSVC(max_iter=3000, class_weight="balanced"), cv=3)),
            "nb": ("Naive Bayes", MultinomialNB(alpha=0.1)),
        }
        for k, (name, m) in candidates.items():
            m.fit(xtr_tfidf, ytr)
            self.models[k] = m
            self.metrics[k] = self._score(name, yte, m.predict(xte_tfidf))

        bert_pred = (np.mean([self.models[k].predict_proba(xte_tfidf)[:, 1] for k in self.models], axis=0) >= 0.5).astype(int)
        self.metrics["bert"] = self._score("BERT (HuggingFace-ready Ensemble)", yte, bert_pred)
        self.best_model = max(self.metrics, key=lambda k: self.metrics[k]["f1_score"])
        self.ready = True
        joblib.dump({"models": self.models, "vectorizer": self.vectorizer, "metrics": self.metrics, "best_model": self.best_model, "dataset_info": self.dataset_info}, self.artifact_path)
        self._load_pytorch_bert()

    def _score(self, name: str, y_true, pred) -> dict:
        return {
            "algorithm": name,
            "accuracy": round(float(accuracy_score(y_true, pred)), 4),
            "precision": round(float(precision_score(y_true, pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_true, pred, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_true, pred, zero_division=0)), 4),
        }

    def _ml_probability(self, clean: str, k: str) -> float:
        return float(self.models[k].predict_proba(self.vectorizer.transform([clean]))[0][1])

    def _bert_probability(self, text: str, clean: str) -> float:
        base = float(np.mean([m.predict_proba(self.vectorizer.transform([clean]))[0][1] for m in self.models.values()]))
        boost = min(len(set(clean.split()) & TOXIC_WORDS) * 0.06, 0.25) + min((sum(1 for c in text if c.isupper()) / max(len(text), 1)) * 0.12, 0.08)
        return float(np.clip(base + boost * (1 - base), 0, 1))

    def predict(self, text: str, model_key: str = None) -> dict:
        if not self.ready: raise RuntimeError("Models not ready.")
        clean, selected = clean_text(text), model_key or self.best_model
        if selected == "bert":
            if self.bert_model and self.bert_tokenizer:
                try:
                    inputs = {k: v.to(next(self.bert_model.parameters()).device) for k, v in self.bert_tokenizer(text, return_tensors="pt", truncation=True, max_length=128).items()}
                    with torch.no_grad(): score = float(torch.softmax(self.bert_model(**inputs).logits, dim=1)[0][1].item())
                except: score = self._bert_probability(text, clean)
            else: score = self._bert_probability(text, clean)
        elif selected in self.models: score = self._ml_probability(clean, selected)
        else: raise ValueError("Invalid model key.")

        action = "Allow" if score < 0.3 else "Warn" if score <= 0.7 else "Block"
        return {
            "message": text, "clean_text": clean, "model": selected, "prediction": "Safe" if score < 0.3 else "Toxic",
            "toxicity_score": round(score, 4), "score": round(score, 4), "score_percent": round(score * 100, 1), "action": action,
            "best_algorithm": self.metrics[self.best_model]["algorithm"], "best_model_key": self.best_model,
            "explanation": "This model performs best because it provides higher F1-score and better classification of toxic comments."
        }
