package server

import (
    "log"
    "net/http"

    "github.com/gorilla/mux"
    "github.com/rs/cors"

    "budget-planer/repository"
    "budget-planer/api/service"
    "budget-planer/api/endpoint"
)

func Start() {
    repo, err := repository.NewJsonFileRepository("budget.json")
    if err != nil {
        log.Fatal("Fehler beim Laden des Repositories:", err)
    }
    svc := &service.EntryService{Repo: repo}
    ep := &endpoint.EntryEndpoint{Service: svc}

    // Router mit mux
    router := mux.NewRouter()

    // /api/entries (GET, POST)
    router.HandleFunc("/api/entries", ep.EntriesHandler).Methods("GET", "POST", "OPTIONS")

    // /api/entries/{id} (PUT, PATCH, DELETE)
    router.HandleFunc("/api/entries/{id:[0-9]+}", ep.EntryByIDHandler).Methods("PUT", "PATCH", "DELETE", "OPTIONS")

    // CORS für alles erlauben (wie Reminder-App)
    handler := cors.New(cors.Options{
        AllowedOrigins:   []string{"*"},
        AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
        AllowedHeaders:   []string{"Content-Type", "Authorization"},
        AllowCredentials: true,
    }).Handler(router)

    log.Println("Budget-Planer API läuft auf http://localhost:8080")
    log.Fatal(http.ListenAndServe(":8080", handler))
}
