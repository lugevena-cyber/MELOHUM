"""Internal proxy for the configured AI provider."""
import hmac
import json
import os
import re
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request as UpstreamRequest, build_opener

from fastapi import HTTPException
from fastapi.responses import Response


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def authorize_model(authorization):
    token = os.getenv("MELOHUM_AI_GATEWAY_TOKEN", "")
    if not re.fullmatch(r"[a-f0-9]{64}", token):
        raise HTTPException(503, "AI 网关尚未配置")
    if not hmac.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
        raise HTTPException(401, "服务认证失败")


def call_model(body):
    url = os.getenv("MELOHUM_AI_PROVIDER_URL", "")
    key = os.getenv("MELOHUM_AI_PROVIDER_KEY", "")
    endpoint = urlsplit(url)
    if endpoint.scheme != "https" or not endpoint.hostname or endpoint.username or endpoint.password or not key:
        raise HTTPException(503, "AI 服务尚未配置")
    if not isinstance(body.get("messages"), list) or not body.get("model") or body.get("stream"):
        raise HTTPException(400, "AI 请求格式有误")

    try:
        request = UpstreamRequest(
            url, data=json.dumps(body, ensure_ascii=False, allow_nan=False).encode(),
            headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"},
            method="POST",
        )
        with build_opener(NoRedirect).open(request, timeout=70) as upstream:
            response = upstream.read(1024 * 1024 + 1)
            if len(response) > 1024 * 1024:
                raise HTTPException(502, "AI 服务响应过大")
            return Response(response, media_type="application/json")
    except HTTPError as error:
        # The frontend uses these codes to distinguish invalid vision inputs.
        status = error.code if error.code in (400, 415, 422, 429) else 502
        raise HTTPException(status, "AI 服务拒绝该请求") from None
    except (URLError, TimeoutError, ValueError):
        raise HTTPException(502, "AI 服务连接失败") from None
