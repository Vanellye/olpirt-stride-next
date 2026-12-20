package main

import (
	"crypto/subtle"
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net/http"
	"os"
	"strings"
	"time"

	"canis-sett-gateway/native"
)

type Gateway struct {
	token string
}

func writeJSON(w http.ResponseWriter, status int, value interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func (g *Gateway) authorize(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		expected := "Bearer " + g.token
		provided := r.Header.Get("Authorization")
		if g.token == "" || subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) != 1 {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
			return
		}
		next(w, r)
	}
}

func methodOnly(method string, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != method {
			w.Header().Set("Allow", method)
			writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "method not allowed"})
			return
		}
		next(w, r)
	}
}

func (g *Gateway) health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "engine": "CANIS Alpha"})
}

func (g *Gateway) companions(w http.ResponseWriter, r *http.Request) {
	items, err := native.ListCompanions()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "companion registry unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, items)
}

func companionID(path string) (string, bool) {
	const prefix = "/v1/companions/"
	if !strings.HasPrefix(path, prefix) {
		return "", false
	}
	id := strings.TrimPrefix(path, prefix)
	if id == "" || strings.Contains(id, "/") || strings.ContainsAny(id, "\\?#") {
		return "", false
	}
	return id, true
}

func (g *Gateway) companion(w http.ResponseWriter, r *http.Request) {
	id, ok := companionID(r.URL.Path)
	if !ok {
		http.NotFound(w, r)
		return
	}
	items, err := native.ListCompanions()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "companion registry unavailable"})
		return
	}
	for _, item := range items {
		if item.ID == id {
			writeJSON(w, http.StatusOK, item)
			return
		}
	}
	http.NotFound(w, r)
}

func (g *Gateway) interact(w http.ResponseWriter, r *http.Request) {
	const suffix = "/interact"
	if !strings.HasSuffix(r.URL.Path, suffix) {
		http.NotFound(w, r)
		return
	}
	id, ok := companionID(strings.TrimSuffix(r.URL.Path, suffix))
	if !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid companion ID"})
		return
	}

	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "application/json" {
		writeJSON(w, http.StatusUnsupportedMediaType, map[string]string{"error": "content type must be application/json"})
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
	defer r.Body.Close()

	var request struct {
		Message string `json:"message"`
	}
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&request); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON request"})
		return
	}
	var extra interface{}
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "request must contain exactly one JSON value"})
		return
	}
	if strings.TrimSpace(request.Message) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "message required"})
		return
	}

	response, err := native.Interact(id, request.Message)
	if err != nil {
		if errors.Is(err, native.ErrCompanionNotFound) {
			http.NotFound(w, r)
			return
		}
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "native interaction failed"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"companion_id": id, "response": response, "engine": "CANIS Alpha"})
}

func (g *Gateway) handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", methodOnly(http.MethodGet, g.health))
	mux.HandleFunc("/v1/companions", g.authorize(methodOnly(http.MethodGet, g.companions)))
	mux.HandleFunc("/v1/companions/", g.authorize(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/interact") {
			methodOnly(http.MethodPost, g.interact)(w, r)
			return
		}
		methodOnly(http.MethodGet, g.companion)(w, r)
	}))
	return mux
}

func main() {
	token := os.Getenv("CANIS_GATEWAY_TOKEN")
	if token == "" {
		log.Fatal("CANIS_GATEWAY_TOKEN must be configured")
	}
	server := &http.Server{
		Addr:              ":8080",
		Handler:           (&Gateway{token: token}).handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Println("CANIS Sett Gateway listening on :8080")
	log.Fatal(server.ListenAndServe())
}
