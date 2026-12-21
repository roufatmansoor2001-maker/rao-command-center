"""Small SQLite event store for local development and single-instance hosting."""
import json
import os
import sqlite3
from pathlib import Path
from threading import RLock

from .schemas import AgentEvent, AgentMessage, AgentResult


class EventStore:
    def __init__(self, path: str | None = None):
        configured = path or os.getenv("RAO_DB_PATH", "data/rao_agent_runtime.sqlite3")
        self.path = Path(configured)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.lock = RLock()
        with self._connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS runs (
                    run_id TEXT PRIMARY KEY, objective TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'running',
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    finished_at TEXT
                );
                CREATE TABLE IF NOT EXISTS events (
                    event_id TEXT PRIMARY KEY, run_id TEXT NOT NULL,
                    agent_id TEXT NOT NULL, status TEXT NOT NULL,
                    payload TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS messages (
                    message_id TEXT PRIMARY KEY, run_id TEXT NOT NULL,
                    from_agent TEXT NOT NULL, to_agent TEXT NOT NULL,
                    payload TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS results (
                    task_id TEXT PRIMARY KEY, run_id TEXT NOT NULL,
                    agent_id TEXT NOT NULL, payload TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS idx_events_run ON events(run_id);
                CREATE INDEX IF NOT EXISTS idx_messages_run ON messages(run_id);
                CREATE INDEX IF NOT EXISTS idx_results_run ON results(run_id);
            """)

    def _connect(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def start_run(self, run_id: str, objective: str):
        with self.lock, self._connect() as db:
            db.execute("INSERT INTO runs(run_id, objective) VALUES (?, ?)", (run_id, objective))

    def add_event(self, event: AgentEvent):
        with self.lock, self._connect() as db:
            db.execute(
                "INSERT INTO events(event_id, run_id, agent_id, status, payload) VALUES (?, ?, ?, ?, ?)",
                (event.event_id, event.run_id, event.agent_id.value, event.status.value,
                 event.model_dump_json()),
            )

    def add_message(self, message: AgentMessage):
        with self.lock, self._connect() as db:
            db.execute(
                "INSERT INTO messages(message_id, run_id, from_agent, to_agent, payload) VALUES (?, ?, ?, ?, ?)",
                (message.message_id, message.run_id, message.from_agent.value,
                 message.to_agent.value, message.model_dump_json()),
            )

    def add_result(self, result: AgentResult):
        with self.lock, self._connect() as db:
            db.execute(
                "INSERT INTO results(task_id, run_id, agent_id, payload) VALUES (?, ?, ?, ?)",
                (result.task_id, result.run_id, result.agent_id.value, result.model_dump_json()),
            )

    def finish_run(self, run_id: str, status: str):
        with self.lock, self._connect() as db:
            db.execute(
                "UPDATE runs SET status=?, finished_at=CURRENT_TIMESTAMP WHERE run_id=?",
                (status, run_id),
            )

    def get_run(self, run_id: str) -> dict | None:
        with self._connect() as db:
            run = db.execute("SELECT * FROM runs WHERE run_id=?", (run_id,)).fetchone()
            if not run:
                return None
            def rows(table):
                items = [dict(row) for row in db.execute(
                    f"SELECT * FROM {table} WHERE run_id=? ORDER BY rowid", (run_id,)
                )]
                for item in items:
                    item["payload"] = json.loads(item["payload"])
                return items
            return {
                "run": dict(run),
                "events": rows("events"),
                "messages": rows("messages"),
                "results": rows("results"),
            }
