import json, os, uuid
from datetime import datetime
from pathlib import Path

class Storage:
    def __init__(self) -> None:
        self.json_path = Path(__file__).resolve().parent.parent / "database" / "local_db.json"
        self.mongo, self.collections = None, {}
        try:
            from pymongo import MongoClient
            client = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"), serverSelectionTimeoutMS=900)
            client.admin.command("ping")
            self.mongo = client[os.getenv("MONGO_DB", "cybershield")]
            self.collections = {n: self.mongo[n] for n in ["users", "admins", "login_records", "toxic_logs", "prediction_history", "reports", "activity"]}
        except:
            self.json_path.parent.mkdir(parents=True, exist_ok=True)
            if not self.json_path.exists():
                self.json_path.write_text(json.dumps({n: [] for n in ["users", "admins", "login_records", "toxic_logs", "prediction_history", "reports", "activity"]}, indent=2))

    def _read(self): return json.loads(self.json_path.read_text(encoding="utf-8"))
    def _write(self, data): self.json_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    def now(self): return datetime.now().isoformat(timespec="seconds")

    def insert(self, collection: str, doc: dict) -> dict:
        doc = {**doc, "id": doc.get("id", str(uuid.uuid4())), "created_at": doc.get("created_at", self.now())}
        if self.mongo is not None:
            self.collections[collection].insert_one(doc)
            doc.pop("_id", None)
            return doc
        data = self._read()
        data[collection].append(doc)
        self._write(data)
        return doc

    def find(self, collection: str, query: dict = None) -> list:
        q = query or {}
        if self.mongo is not None: return list(self.collections[collection].find(q, {"_id": 0}))
        return [r for r in self._read().get(collection, []) if all(r.get(k) == v for k, v in q.items())]

    def find_one(self, collection: str, query: dict) -> dict | None:
        r = self.find(collection, query)
        return r[0] if r else None

    def delete_many(self, collection: str, query: dict) -> int:
        if self.mongo is not None: return self.collections[collection].delete_many(query).deleted_count
        data = self._read()
        before = len(data[collection])
        data[collection] = [r for r in data[collection] if not all(r.get(k) == v for k, v in query.items())]
        self._write(data)
        return before - len(data[collection])

    def update_one(self, collection: str, query: dict, updates: dict) -> dict | None:
        upd = {**updates, "updated_at": self.now()}
        if self.mongo is not None:
            self.collections[collection].update_one(query, {"$set": upd})
            return self.find_one(collection, query)
        data = self._read()
        for r in data[collection]:
            if all(r.get(k) == v for k, v in query.items()):
                r.update(upd)
                self._write(data)
                return r
        return None
