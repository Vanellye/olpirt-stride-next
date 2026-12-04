package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func performRequest(handler http.Handler, method, path, token, body string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	return rec
}

func TestHealthRouteIsPublicAndReadOnly(t *testing.T) {
	handler := (&Gateway{}).routes()
	if got := performRequest(handler, http.MethodGet, "/health", "", "").Code; got != http.StatusOK {
		t.Fatalf("GET /health: want 200, got %d", got)
	}
	if got := performRequest(handler, http.MethodPost, "/health", "", "{}").Code; got != http.StatusMethodNotAllowed {
		t.Fatalf("POST /health: want 405, got %d", got)
	}
}

func TestCompanionRoutesRequireBearerToken(t *testing.T) {
	handler := (&Gateway{token: "test-token"}).routes()
	for _, route := range []string{"/v1/companions", "/v1/companions/YARO-0001", "/v1/companions/YARO-0001/interact"} {
		rec := performRequest(handler, http.MethodGet, route, "", "")
		if rec.Code != http.StatusUnauthorized {
			t.Errorf("%s without token: want 401, got %d", route, rec.Code)
		}
	}
}

func TestInteractionRouteValidatesMethodAndPayload(t *testing.T) {
	handler := (&Gateway{token: "test-token"}).routes()
	path := "/v1/companions/YARO-0001/interact"
	if got := performRequest(handler, http.MethodGet, path, "test-token", "").Code; got != http.StatusMethodNotAllowed {
		t.Fatalf("GET interaction: want 405, got %d", got)
	}
	if got := performRequest(handler, http.MethodPost, path, "test-token", "{").Code; got != http.StatusBadRequest {
		t.Fatalf("malformed interaction JSON: want 400, got %d", got)
	}
	if got := performRequest(handler, http.MethodPost, path, "test-token", `{"message":"   "}`).Code; got != http.StatusBadRequest {
		t.Fatalf("blank interaction message: want 400, got %d", got)
	}
}

func TestMalformedCompanionPathsDoNotDispatch(t *testing.T) {
	handler := (&Gateway{token: "test-token"}).routes()
	for _, path := range []string{"/v1/companions/", "/v1/companions/YARO-0001/extra"} {
		rec := performRequest(handler, http.MethodGet, path, "test-token", "")
		if rec.Code != http.StatusNotFound {
			t.Errorf("%s: want 404, got %d", path, rec.Code)
		}
	}
}
