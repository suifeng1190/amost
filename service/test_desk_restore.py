from pathlib import Path
import sqlite3
import tempfile
import unittest


class RestoreTest(unittest.TestCase):
    def test_restore_feedback_and_key_state_to_new_database(self):
        schema = (Path(__file__).resolve().parents[1] / "worker/desk-schema.sql").read_text()
        with tempfile.TemporaryDirectory() as folder:
            source = sqlite3.connect(":memory:")
            source.executescript(schema)
            source.execute("INSERT INTO desk_feedback(account,note,at,done) VALUES(?,?,?,?)",
                           ("fixture", "example", 17, 1))
            source.execute("INSERT INTO mcp_keys VALUES(?,?,?)", ("fixture", "test-digest", 90))
            source.commit()
            backup = sqlite3.connect(Path(folder) / "snapshot.db")
            source.backup(backup)
            restored = sqlite3.connect(":memory:")
            backup.backup(restored)
            self.assertEqual(restored.execute("PRAGMA integrity_check").fetchone(), ("ok",))
            for table in ("desk_feedback", "mcp_keys", "desk_counts"):
                self.assertEqual(restored.execute("SELECT * FROM "+table).fetchall(),
                                 source.execute("SELECT * FROM "+table).fetchall())
            restored.close()
            backup.close()
            source.close()


if __name__ == "__main__":
    unittest.main()
