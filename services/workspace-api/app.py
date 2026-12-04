"""Private workspace data service. The website authenticates its own session first."""

import hmac
import json
import os
import re
import time

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
import psycopg
from model_gateway import authorize_model, call_model


KINDS = {"projects", "patches", "materials", "drafts", "settings", "chats"}
IDENTIFIER = re.compile(r"[\w.:-]{1,160}", re.ASCII)
MAX_REVISION = 2**53 - 1
MAX_BODY = 8 * 1024 * 1024


def create_app():
    token = os.environ["MELOHUM_WORKSPACE_TOKEN"]
    if not re.fullmatch(r"[0-9a-f]{64}", token):
        raise RuntimeError("Invalid workspace service token")
    database = os.environ["MELOHUM_WORKSPACE_DATABASE"]
    app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)

    def connect():
        return psycopg.connect(dbname=database, connect_timeout=4, options="-c statement_timeout=10000")

    def identity(request, kind):
        authorization = request.headers.get("Authorization", "")
        if not hmac.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
            raise HTTPException(401, "服务认证失败")
        owner = request.headers.get("X-Melohum-Owner", "")
        if not IDENTIFIER.fullmatch(owner):
            raise HTTPException(400, "账号编号无效")
        if kind not in KINDS:
            raise HTTPException(404, "接口不存在")
        return owner

    async def read_json(request):
        content = bytearray()
        async for chunk in request.stream():
            if len(content) + len(chunk) > MAX_BODY:
                raise HTTPException(413, "数据过大")
            content.extend(chunk)
        try:
            value = json.loads(content)
        except (UnicodeError, ValueError):
            raise HTTPException(400, "请求必须是有效 JSON") from None
        if not isinstance(value, dict):
            raise HTTPException(400, "请求必须是 JSON 对象")
        return value

    @app.exception_handler(HTTPException)
    async def http_error(_request, error):
        return JSONResponse({"error": error.detail}, status_code=error.status_code)

    @app.middleware("http")
    async def private_response(request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "private, no-store"
        return response

    @app.get("/data/{kind}")
    def list_records(kind: str, request: Request):
        owner = identity(request, kind)
        with connect() as connection:
            rows = connection.execute(
                """SELECT id, payload, revision FROM documents
                   WHERE owner=%s AND kind=%s AND deleted=0 ORDER BY updated_at DESC, id""",
                (owner, kind),
            ).fetchall()
        return {"items": [{"id": key, "payload": json.loads(payload), "revision": rev}
                          for key, payload, rev in rows]}

    @app.post("/model/chat")
    async def model(request: Request):
        authorize_model(request.headers.get("Authorization", ""))
        body = await read_json(request)
        return await run_in_threadpool(call_model, body)

    @app.get("/status")
    def status(request: Request):
        owner = identity(request, "projects")
        with connect() as connection:
            rows = connection.execute(
                """SELECT kind, COUNT(*), MAX(updated_at)
                   FROM documents WHERE owner=%s AND deleted=0 GROUP BY kind""", (owner,),
            ).fetchall()
        return {"provider": "sites", "limits": {"audioBytes": 25 * 1024 * 1024},
                "collections": [{"kind": kind, "count": count, "updatedAt": updated}
                                for kind, count, updated in rows]}

    def save_rows(owner, kind, rows):
        saved = []
        now = time.time_ns() // 1_000_000
        with connect() as connection:
            for key, payload, expected in sorted(rows):
                if expected is None:
                    result = connection.execute(
                        """INSERT INTO documents(owner,kind,id,payload,revision,deleted,updated_at)
                           VALUES(%s,%s,%s,%s,1,0,%s) ON CONFLICT DO NOTHING RETURNING id,revision""",
                        (owner, kind, key, payload, now),
                    )
                else:
                    result = connection.execute(
                        """UPDATE documents SET payload=%s,revision=revision+1,updated_at=%s
                           WHERE owner=%s AND kind=%s AND id=%s AND revision=%s AND deleted=0
                           RETURNING id,revision""",
                        (payload, now, owner, kind, key, expected),
                    )
                if row := result.fetchone():
                    saved.append({"id": row[0], "revision": row[1]})
        by_id = {item["id"]: item for item in saved}
        return [by_id[key] for key, *_ in rows if key in by_id]

    @app.put("/data/{kind}")
    async def save_records(kind: str, request: Request):
        owner = identity(request, kind)
        items = (await read_json(request)).get("items")
        if not isinstance(items, list) or len(items) > 200:
            raise HTTPException(400, "每次最多保存 200 条记录")
        rows = []
        seen = set()
        for item in items:
            payload = item.get("payload") if isinstance(item, dict) else None
            key = payload.get("id") if isinstance(payload, dict) else None
            if not isinstance(key, str) or not IDENTIFIER.fullmatch(key) or key in seen:
                raise HTTPException(400, "记录编号无效或重复")
            expected = item.get("expectedRevision")
            if "expectedRevision" not in item or (expected is not None and
                (type(expected) is not int or not 1 <= expected <= MAX_REVISION)):
                raise HTTPException(400, "缺少有效的数据版本")
            try:
                encoded = json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
                size = len(encoded.encode())
            except (UnicodeError, ValueError):
                raise HTTPException(400, "记录内容无效") from None
            if size > 512 * 1024:
                raise HTTPException(413, "单条记录超过 512 KB，请拆分作品")
            rows.append((key, encoded, expected))
            seen.add(key)
        saved = await run_in_threadpool(save_rows, owner, kind, rows)
        if len(saved) != len(rows):
            return JSONResponse({"error":"作品在其他窗口发生变化，请备份当前编辑后刷新，避免覆盖。",
                                 "items":saved}, status_code=409)
        return {"items": saved}

    def delete_row(owner, kind, key, expected):
        with connect() as connection:
            return connection.execute(
                """UPDATE documents SET payload=NULL,deleted=1,revision=revision+1,updated_at=%s
                   WHERE owner=%s AND kind=%s AND id=%s AND revision=%s AND deleted=0
                   RETURNING id,revision""",
                (time.time_ns() // 1_000_000, owner, kind, key, expected),
            ).fetchone()

    @app.delete("/data/{kind}/{key}")
    async def delete_record(kind: str, key: str, request: Request):
        owner = identity(request, kind)
        if not IDENTIFIER.fullmatch(key):
            raise HTTPException(400, "记录编号无效")
        expected = (await read_json(request)).get("expectedRevision")
        if type(expected) is not int or not 1 <= expected <= MAX_REVISION:
            raise HTTPException(409, "请先读取最新记录再删除")
        row = await run_in_threadpool(delete_row, owner, kind, key, expected)
        if not row:
            raise HTTPException(409, "记录已修改或删除，请刷新后重试")
        return {"id": row[0], "revision": row[1]}

    return app
