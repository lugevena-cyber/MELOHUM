"""Import a consistent SQLite workspace snapshot into an empty PostgreSQL schema."""

import argparse
from contextlib import contextmanager
from itertools import islice
import json
from pathlib import Path
import sqlite3

import psycopg
from psycopg import sql


TABLES = (
    "documents", "email_users", "email_sessions", "email_challenges",
    "auth_rate_limits", "ai_service_config", "social_sessions",
    "announcements", "api_usage_daily", "announcement_reads",
)


@contextmanager
def open_snapshot(snapshot: Path):
    if snapshot.suffix.lower() == ".json":
        with snapshot.open(encoding="utf-8") as file:
            data = json.load(file)
        if data.get("format") != "melohum-d1-snapshot.v1" or set(data["tables"]) != set(TABLES):
            raise ValueError("Unknown or incomplete D1 snapshot")
        yield lambda table: (data["tables"][table]["columns"], iter(data["tables"][table]["rows"]))
        return

    source = sqlite3.connect(snapshot.resolve().as_uri() + "?mode=ro", uri=True)
    try:
        source.execute("BEGIN")

        def read_table(table):
            records = source.execute(f'SELECT * FROM "{table}"')
            return [column[0] for column in records.description], iter(records)

        yield read_table
    finally:
        source.close()


def import_snapshot(snapshot: Path, database: str) -> dict[str, int]:
    counts = {}
    with open_snapshot(snapshot) as read_table:
        with psycopg.connect(dbname=database) as destination:
            with destination.cursor() as target:
                table_names = sql.SQL(", ").join(map(sql.Identifier, TABLES))
                target.execute(sql.SQL("LOCK TABLE {} IN ACCESS EXCLUSIVE MODE").format(table_names))
                for table in TABLES:
                    name = sql.Identifier(table)
                    target.execute(sql.SQL("SELECT EXISTS (SELECT 1 FROM {})").format(name))
                    if target.fetchone()[0]:
                        raise ValueError(f"Target table {table} is not empty")

                    columns, records = read_table(table)
                    target.execute(sql.SQL("SELECT * FROM {} LIMIT 0").format(name))
                    if len(columns) != len(target.description) or set(columns) != {column.name for column in target.description}:
                        raise ValueError(f"Column mismatch in {table}")

                    insert = sql.SQL("INSERT INTO {} ({}) VALUES ({})").format(
                        name, sql.SQL(", ").join(map(sql.Identifier, columns)),
                        sql.SQL(", ").join(sql.Placeholder() for _ in columns),
                    )
                    copied = 0
                    while batch := list(islice(records, 500)):
                        target.executemany(insert, batch)
                        copied += len(batch)
                    target.execute(sql.SQL("SELECT COUNT(*) FROM {}").format(name))
                    if target.fetchone()[0] != copied:
                        raise ValueError(f"Copied row count mismatch in {table}")
                    counts[table] = copied

                target.execute("SELECT COALESCE(MAX(id), 0) + 1 FROM announcements")
                next_announcement = target.fetchone()[0]
                target.execute(
                    sql.SQL("ALTER TABLE announcements ALTER COLUMN id RESTART WITH {}")
                    .format(sql.Literal(next_announcement))
                )
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--database", required=True)
    options = parser.parse_args()
    for table, count in import_snapshot(options.snapshot, options.database).items():
        print(f"{table}: {count}")
