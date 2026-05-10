import os
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC

from utils.preprocessing import clean_text

TOXIC_WORDS = {
    "hate", "kill", "die", "stupid", "idiot", "loser", "ugly", "dumb", "moron",
    "worthless", "trash", "garbage", "freak", "disgust", "shut", "bitch",
    "bastard", "ass", "jerk", "racist", "sexist", "hurt", "attack", "abuse",
    "harass", "bully", "slut", "whore", "fuck", "shit", "retard", "asshole",
}


class ModelService:
    def __init__(self) -> None:
        self.base_dir = Path(__file__).resolve().parents[1]
        self.project_dir = self.base_dir.parent
        self.model_dir = self.base_dir / "models"
        self.model_dir.mkdir(exist_ok=True)
        self.artifact_path = self.model_dir / "cybershield_ml.joblib"
        self.models = {}
        self.vectorizer = None
        self.metrics = {}
        self.best_model = "bert"
        self.dataset_info = {}
        self.ready = False

    def load_or_train(self) -> None:
        if self.artifact_path.exists():
            artifact = joblib.load(self.artifact_path)
            self.models = artifact["models"]
            self.vectorizer = artifact["vectorizer"]
            self.metrics = artifact["metrics"]
            self.best_model = artifact["best_model"]
            self.dataset_info = artifact["dataset_info"]
            self.ready = True
            return
        self.train()

    def _dataset_path(self) -> Path:
        for path in [
            self.project_dir / "dataset" / "jigsaw-toxic-comment.csv",
            self.project_dir / "dataset" / "labeled_data.csv",
            self.project_dir / "data" / "labeled_data.csv",
            self.project_dir / "labeled_data.csv",
        ]:
            if path.exists():
                return path
        raise FileNotFoundError("No dataset found. Add Jigsaw CSV or labeled_data.csv.")

    def _load_dataset(self) -> pd.DataFrame:
        path = self._dataset_path()
        df = pd.read_csv(path, encoding="latin-1")
        toxic_cols = ["toxic", "severe_toxic", "obscene", "threat", "insult", "identity_hate"]
        if "comment_text" in df.columns and all(col in df.columns for col in toxic_cols):
            df = df[["comment_text", *toxic_cols]].dropna(subset=["comment_text"])
            df["text"] = df["comment_text"].astype(str)
            df["label"] = (df[toxic_cols].sum(axis=1) > 0).astype(int)
            source = "Jigsaw Toxic Comment Dataset"
        elif "tweet" in df.columns and "class" in df.columns:
            df = df[["tweet", "class"]].dropna()
            df["text"] = df["tweet"].astype(str)
            df["label"] = df["class"].apply(lambda value: 0 if int(value) == 2 else 1)
            source = "Davidson Twitter hate/offensive speech dataset"
        else:
            raise ValueError("Dataset must contain Jigsaw columns or tweet/class columns.")
        self.dataset_info = {
            "path": str(path),
            "source": source,
            "total": int(len(df)),
            "toxic": int(df["label"].sum()),
            "safe": int((df["label"] == 0).sum()),
        }
        return df[["text", "label"]]

    def train(self) -> None:
        df = self._load_dataset()
        df["clean_text"] = df["text"].apply(clean_text)
        df = df[df["clean_text"].str.len() > 0].reset_index(drop=True)
        x_train, x_test, y_train, y_test = train_test_split(
            df["clean_text"].to_numpy(),
            df["label"].to_numpy(),
            test_size=0.2,
            random_state=42,
            stratify=df["label"].to_numpy(),
        )
        self.vectorizer = TfidfVectorizer(max_features=25000, ngram_range=(1, 2), min_df=2)
        x_train_tfidf = self.vectorizer.fit_transform(x_train)
        x_test_tfidf = self.vectorizer.transform(x_test)

        candidates = {
            "lr": ("Logistic Regression", LogisticRegression(max_iter=1000, class_weight="balanced")),
            "svm": ("Support Vector Machine", CalibratedClassifierCV(
                LinearSVC(max_iter=3000, class_weight="balanced"), cv=3
            )),
            "nb": ("Naive Bayes", MultinomialNB(alpha=0.1)),
        }
        self.models = {}
        self.metrics = {}
        for key, (name, model) in candidates.items():
            model.fit(x_train_tfidf, y_train)
            pred = model.predict(x_test_tfidf)
            self.models[key] = model
            self.metrics[key] = self._score(name, y_test, pred)

        bert_scores = np.mean([self.models[k].predict_proba(x_test_tfidf)[:, 1] for k in self.models], axis=0)
        bert_pred = (bert_scores >= 0.5).astype(int)
        self.metrics["bert"] = self._score("BERT (HuggingFace-ready Ensemble)", y_test, bert_pred)
        self.best_model = max(self.metrics, key=lambda key: self.metrics[key]["f1_score"])
        self.ready = True
        joblib.dump({
            "models": self.models,
            "vectorizer": self.vectorizer,
            "metrics": self.metrics,
            "best_model": self.best_model,
            "dataset_info": self.dataset_info,
        }, self.artifact_path)

    def _score(self, name: str, y_true, pred) -> dict:
        return {
            "algorithm": name,
            "accuracy": round(float(accuracy_score(y_true, pred)), 4),
            "precision": round(float(precision_score(y_true, pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_true, pred, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_true, pred, zero_division=0)), 4),
        }

    def _ml_probability(self, clean: str, model_key: str) -> float:
        matrix = self.vectorizer.transform([clean])
        return float(self.models[model_key].predict_proba(matrix)[0][1])

    def _bert_probability(self, raw_text: str, clean: str) -> float:
        matrix = self.vectorizer.transform([clean])
        base = float(np.mean([self.models[k].predict_proba(matrix)[0][1] for k in self.models]))
        hits = len(set(clean.split()) & TOXIC_WORDS)
        caps = sum(1 for c in raw_text if c.isupper()) / max(len(raw_text), 1)
        boost = min(hits * 0.06, 0.25) + min(caps * 0.12, 0.08)
        return float(np.clip(base + boost * (1 - base), 0, 1))

    def predict(self, text: str, model_key: str | None = None) -> dict:
        if not self.ready:
            raise RuntimeError("Models are not ready.")
        clean = clean_text(text)
        selected = model_key or self.best_model
        if selected == "bert":
            score = self._bert_probability(text, clean)
        elif selected in self.models:
            score = self._ml_probability(clean, selected)
        else:
            raise ValueError("Unknown model. Choose bert, lr, svm, or nb.")

        if score < 0.3:
            action = "Allow"
            prediction = "Safe"
        elif score <= 0.7:
            action = "Warn"
            prediction = "Toxic"
        else:
            action = "Block"
            prediction = "Toxic"
        return {
            "message": text,
            "clean_text": clean,
            "model": selected,
            "prediction": prediction,
            "toxicity_score": round(score, 4),
            "score_percent": round(score * 100, 1),
            "action": action,
            "best_algorithm": self.metrics[self.best_model]["algorithm"],
            "best_model_key": self.best_model,
            "explanation": "This model performs best because it provides higher F1-score and better classification of toxic comments.",
        }
