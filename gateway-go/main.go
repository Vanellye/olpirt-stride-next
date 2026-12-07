package main

import (
	"encoding/json"
	"errors"
	"log"
	"net"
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
		if g.token == "" || r.Header.Get("Authorization") != "Bearer "+g.token {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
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
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "engine": "CANIS Alpha"})
}

func (g *Gateway) companions(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	items, err := native.ListCompanions()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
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
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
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
	if strings.TrimSpace(request.Message) == "" || len(request.Message) > 4000 {
		http.Error(w, "message must contain 1–4000 characters", http.StatusBadRequest)
		return
	}
	response, err := native.Interact(id, request.Message)
	if err != nil {
		status := http.StatusInternalServerError
		if errors.Is(err, errors.New("companion not found")) || err.Error() == "companion not found" {
			status = http.StatusNotFound
		}
		writeJSON(w, status, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"companion_id": id,
		"response": response,
		"engine": "CANIS Alpha",
	})
}

func loopbackAddress() string {
	addr := os.Getenv("CANIS_GATEWAY_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8766"
	}
	host, _, err := net.SplitHostPort(addr)
	if err != nil || (host != "127.0.0.1" && host != "localhost" && host != "::1") {
		log.Fatal("CANIS_GATEWAY_ADDR must bind to 127.0.0.1, localhost, or ::1")
	}
	return addr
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
		Addr: loopbackAddress(), Handler: mux,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout: 10 * time.Second,
		WriteTimeout: 130 * time.Second,
		IdleTimeout: 60 * time.Second,
	}
	log.Println("CANIS Alpha local gateway listening on " + server.Addr)
	log.Fatal(server.ListenAndServe())
}
