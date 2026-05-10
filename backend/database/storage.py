import json
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any


class Storage:
    """MongoDB storage with a JSON fallback for easy local demonstration."""

    def __init__(self) -> None:
        self.base_dir = Path(__file__).resolve().parents[1]
        self.json_path = self.base_dir / "database" / "local_db.json"
        self.mongo = None
        self.collections = {}
        self._connect_mongo()
        if self.mongo is None:
            self._ensure_json_db()

    def _connect_mongo(self) -> None:
        try:
            from pymongo import MongoClient

            uri = os.getenv("MONGO_URI", "mongodb://localhost:27017")
            client = MongoClient(uri, serverSelectionTimeoutMS=900)
            client.admin.command("ping")
            db = client[os.getenv("MONGO_DB", "cybershield")]
            names = [
                "users", "admins", "login_records", "toxic_logs",
                "prediction_history", "reports", "activity",
            ]
            self.mongo = db
            self.collections = {name: db[name] for name in names}
        except Exception:
            self.mongo = None

    def _ensure_json_db(self) -> None:
        self.json_path.parent.mkdir(parents=True, exist_ok=True)
        if not self.json_path.exists():
            data = {
                "users": [], "admins": [], "login_records": [], "toxic_logs": [],
                "prediction_history": [], "reports": [], "activity": [],
            }
            self.json_path.write_text(json.dumps(data, indent=2), encoding="utf-8")

    def _read(self) -> dict[str, list[dict[str, Any]]]:
        return json.loads(self.json_path.read_text(encoding="utf-8"))

    def _write(self, data: dict[str, list[dict[str, Any]]]) -> None:
        self.json_path.write_text(json.dumps(data, indent=2), encoding="utf-8")

    def now(self) -> str:
        return datetime.now().isoformat(timespec="seconds")

    def insert(self, collection: str, document: dict[str, Any]) -> dict[str, Any]:
        document = dict(document)
        document.setdefault("id", str(uuid.uuid4()))
        document.setdefault("created_at", self.now())
        if self.mongo is not None:
            self.collections[collection].insert_one(document)
            document.pop("_id", None)
            return document
        data = self._read()
        data[collection].append(document)
        self._write(data)
        return document

    def find(self, collection: str, query: dict[str, Any] | None = None) -> list[dict[str, Any]]:
        query = query or {}
        if self.mongo is not None:
            rows = list(self.collections[collection].find(query, {"_id": 0}))
            return rows
        rows = self._read().get(collection, [])
        return [row for row in rows if all(row.get(k) == v for k, v in query.items())]

    def find_one(self, collection: str, query: dict[str, Any]) -> dict[str, Any] | None:
        rows = self.find(collection, query)
        return rows[0] if rows else None

    def delete_many(self, collection: str, query: dict[str, Any]) -> int:
        if self.mongo is not None:
            return self.collections[collection].delete_many(query).deleted_count
        data = self._read()
        before = len(data[collection])
        data[collection] = [
            row for row in data[collection]
            if not all(row.get(k) == v for k, v in query.items())
        ]
        self._write(data)
        return before - len(data[collection])

    def update_one(self, collection: str, query: dict[str, Any], updates: dict[str, Any]) -> dict[str, Any] | None:
        updates = dict(updates)
        updates["updated_at"] = self.now()
        if self.mongo is not None:
            self.collections[collection].update_one(query, {"$set": updates})
            return self.find_one(collection, query)
        data = self._read()
        for row in data[collection]:
            if all(row.get(k) == v for k, v in query.items()):
                row.update(updates)
                self._write(data)
                return row
        return None
