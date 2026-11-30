package main

import (
	"encoding/json"
	"errors"
	"log"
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
		if g.token == "" ||
			r.Header.Get("Authorization") != "Bearer "+g.token {
			writeJSON(w, http.StatusUnauthorized, map[string]string{
				"error": "unauthorized",
			})
			return
		}
		next(w, r)
	}
}

func (g *Gateway) health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"status": "ok",
		"engine": "CANIS Alpha",
	})
}

func (g *Gateway) companions(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	items, err := native.ListCompanions()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, items)
}

func (g *Gateway) companion(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	id := strings.TrimPrefix(r.URL.Path, "/v1/companions/")
	if id == "" || strings.Contains(id, "/") {
		http.NotFound(w, r)
		return
	}

	items, err := native.ListCompanions()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{
			"error": err.Error(),
		})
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
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	id := strings.TrimPrefix(r.URL.Path, "/v1/companions/")
	id = strings.TrimSuffix(id, "/interact")

	if id == "" || strings.Contains(id, "/") {
		http.Error(w, "invalid companion ID", http.StatusBadRequest)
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
		http.Error(w, "invalid JSON request", http.StatusBadRequest)
		return
	}

	if strings.TrimSpace(request.Message) == "" {
		http.Error(w, "message required", http.StatusBadRequest)
		return
	}

	response, err := native.Interact(id, request.Message)
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, errors.New("companion not found")) {
			status = http.StatusNotFound
		}
		if err.Error() == "companion not found" {
			status = http.StatusNotFound
		}
		writeJSON(w, status, map[string]string{"error": err.Error()})
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"companion_id": id,
		"response":     response,
		"engine":       "CANIS Alpha",
	})
}

func main() {
	token := os.Getenv("CANIS_GATEWAY_TOKEN")
	if token == "" {
		log.Fatal("CANIS_GATEWAY_TOKEN must be configured")
	}

	g := &Gateway{token: token}
	mux := http.NewServeMux()

	mux.HandleFunc("/health", g.health)
	mux.HandleFunc("/v1/companions", g.authorize(g.companions))
	mux.HandleFunc("/v1/companions/", g.authorize(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/interact") {
			g.interact(w, r)
			return
		}
		g.companion(w, r)
	}))

	server := &http.Server{
		Addr:              ":8080",
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	log.Println("CANIS Sett Gateway listening on :8080")
	log.Fatal(server.ListenAndServe())
}
