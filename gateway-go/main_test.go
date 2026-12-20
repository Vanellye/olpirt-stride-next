package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func testGateway() http.Handler {
	return (&Gateway{token: "test-token"}).handler()
}

func TestHealthIsPublicAndGetOnly(t *testing.T) {
	handler := testGateway()
	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	res := httptest.NewRecorder()
	handler.ServeHTTP(res, req)
	if res.Code != http.StatusOK {
		t.Fatalf("GET /health: expected 200, got %d", res.Code)
	}

	req = httptest.NewRequest(http.MethodPost, "/health", nil)
	res = httptest.NewRecorder()
	handler.ServeHTTP(res, req)
	if res.Code != http.StatusMethodNotAllowed {
		t.Fatalf("POST /health: expected 405, got %d", res.Code)
	}
	if res.Header().Get("Allow") != http.MethodGet {
		t.Fatalf("expected Allow: GET, got %q", res.Header().Get("Allow"))
	}
}

func TestProtectedRouteRejectsMissingToken(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/v1/companions", nil)
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", res.Code)
	}
}

func TestProtectedRouteRejectsWrongMethod(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/v1/companions", nil)
	req.Header.Set("Authorization", "Bearer test-token")
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405, got %d", res.Code)
	}
}

func TestInteractRejectsWrongContentType(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/v1/companions/YARO-0001/interact", strings.NewReader(`{"message":"hello"}`))
	req.Header.Set("Authorization", "Bearer test-token")
	req.Header.Set("Content-Type", "text/plain")
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("expected 415, got %d", res.Code)
	}
}

func TestInteractRejectsUnknownFields(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/v1/companions/YARO-0001/interact", strings.NewReader(`{"message":"hello","admin":true}`))
	req.Header.Set("Authorization", "Bearer test-token")
	req.Header.Set("Content-Type", "application/json")
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", res.Code)
	}
}

func TestInteractRejectsTrailingJSON(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/v1/companions/YARO-0001/interact", strings.NewReader(`{"message":"hello"} {"message":"second"}`))
	req.Header.Set("Authorization", "Bearer test-token")
	req.Header.Set("Content-Type", "application/json")
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", res.Code)
	}
}

func TestInteractRejectsOversizedBody(t *testing.T) {
	body := `{"message":"` + strings.Repeat("x", 17*1024) + `"}`
	req := httptest.NewRequest(http.MethodPost, "/v1/companions/YARO-0001/interact", strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer test-token")
	req.Header.Set("Content-Type", "application/json")
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for oversized body, got %d", res.Code)
	}
}

func TestInteractUnknownCompanionReturnsNotFound(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/v1/companions/UNKNOWN-COMPANION/interact", strings.NewReader(`{"message":"hello"}`))
	req.Header.Set("Authorization", "Bearer test-token")
	req.Header.Set("Content-Type", "application/json")
	res := httptest.NewRecorder()
	testGateway().ServeHTTP(res, req)
	if res.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d: %s", res.Code, res.Body.String())
	}
}
