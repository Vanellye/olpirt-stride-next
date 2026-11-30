import io
import json
import tempfile
import unittest
from pathlib import Path

from canis.integration_api import create_app

TOKEN = "test-token-that-is-at-least-32-characters-long"
EVENT = {
    "event_id": "api-consent-001",
    "companion_id": "CANIS-ORIG-0001",
    "category": "memory",
    "decision": "granted",
    "policy_version": 1,
    "recorded_at": "2026-11-30T00:00:00Z",
}


def request(app, method="GET", path="/health", body=None, token=TOKEN):
    raw = json.dumps(body).encode() if body is not None else b""
    env = {
        "REQUEST_METHOD": method, "PATH_INFO": path,
        "CONTENT_LENGTH": str(len(raw)), "wsgi.input": io.BytesIO(raw),
        "HTTP_AUTHORIZATION": "Bearer " + token if token else "",
    }
    captured = {}
    def start(status, headers):
        captured["status"] = status
        captured["headers"] = dict(headers)
    result = b"".join(app(env, start))
    captured["body"] = json.loads(result.decode())
    return captured


class IntegrationApiTests(unittest.TestCase):
    def test_health_is_public_and_no_store(self):
        with tempfile.TemporaryDirectory() as d:
            result = request(create_app(data_dir=d), path="/health", token=None)
            self.assertEqual(result["status"], "200 OK")
            self.assertEqual(result["headers"]["Cache-Control"], "no-store")

    def test_missing_token_fails_closed(self):
        with tempfile.TemporaryDirectory() as d:
            result = request(create_app(data_dir=d), path="/v1/companions", token=None)
            self.assertEqual(result["status"], "503 Service Unavailable")

    def test_invalid_token_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            result = request(create_app(data_dir=d, bearer_token=TOKEN), path="/v1/companions", token="x" * 40)
            self.assertEqual(result["status"], "401 Unauthorized")

    def test_consent_event_record_and_idempotent_retry(self):
        with tempfile.TemporaryDirectory() as d:
            app = create_app(data_dir=d, bearer_token=TOKEN)
            first = request(app, "POST", "/v1/consent", EVENT)
            second = request(app, "POST", "/v1/consent", EVENT)
            self.assertEqual(first["status"], "201 Created")
            self.assertEqual(second["status"], "200 OK")
            self.assertEqual(second["body"]["status"], "duplicate")
            self.assertIn("event_hash", first["body"])

    def test_invalid_consent_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            app = create_app(data_dir=d, bearer_token=TOKEN)
            result = request(app, "POST", "/v1/consent", dict(EVENT, extra=True))
            self.assertEqual(result["status"], "400 Bad Request")

    def test_actions_are_not_exposed(self):
        with tempfile.TemporaryDirectory() as d:
            app = create_app(data_dir=d, bearer_token=TOKEN)
            result = request(app, "POST", "/v1/actions", {})
            self.assertEqual(result["status"], "403 Forbidden")

    def test_unknown_route_not_found(self):
        with tempfile.TemporaryDirectory() as d:
            app = create_app(data_dir=d, bearer_token=TOKEN)
            result = request(app, path="/v1/admin")
            self.assertEqual(result["status"], "404 Not Found")


if __name__ == "__main__":
    unittest.main()
