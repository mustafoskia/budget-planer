package endpoint

import (
    "encoding/json"
    "net/http"
    "strconv"

    "github.com/gorilla/mux"

    "budget-planer/model"
    "budget-planer/api/service"
)

type EntryEndpoint struct {
    Service *service.EntryService
}

// Handler für /api/entries (GET, POST)
func (ep *EntryEndpoint) EntriesHandler(w http.ResponseWriter, r *http.Request) {
    switch r.Method {
    case http.MethodGet:
        ep.GetAll(w, r)
    case http.MethodPost:
        ep.Add(w, r)
    default:
        http.Error(w, "Methode nicht erlaubt", http.StatusMethodNotAllowed)
    }
}

// Handler für /api/entries/{id} (PUT, PATCH, DELETE)
func (ep *EntryEndpoint) EntryByIDHandler(w http.ResponseWriter, r *http.Request) {
    vars := mux.Vars(r)
    idStr := vars["id"]
    id, err := strconv.ParseInt(idStr, 10, 64)
    if err != nil {
        http.Error(w, "ungültige ID", http.StatusBadRequest)
        return
    }

    switch r.Method {
    case http.MethodDelete:
        ep.Delete(w, r, id)
    case http.MethodPut:
        ep.Update(w, r, id)
    case http.MethodPatch:
        ep.Patch(w, r, id)
    default:
        http.Error(w, "Methode nicht erlaubt", http.StatusMethodNotAllowed)
    }
}

func (ep *EntryEndpoint) GetAll(w http.ResponseWriter, r *http.Request) {
    entries, err := ep.Service.GetAll()
    if err != nil {
        http.Error(w, "Fehler beim Laden", http.StatusInternalServerError)
        return
    }
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(entries)
}

func (ep *EntryEndpoint) Add(w http.ResponseWriter, r *http.Request) {
    var entry model.Entry
    if err := json.NewDecoder(r.Body).Decode(&entry); err != nil {
        http.Error(w, "ungültige Daten", http.StatusBadRequest)
        return
    }
    created, err := ep.Service.Add(entry)
    if err != nil {
        http.Error(w, "Fehler beim Speichern", http.StatusInternalServerError)
        return
    }
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(http.StatusCreated)
    json.NewEncoder(w).Encode(created)
}

func (ep *EntryEndpoint) Delete(w http.ResponseWriter, r *http.Request, id int64) {
    err := ep.Service.Delete(id)
    if err != nil {
        http.Error(w, "Eintrag nicht gefunden", http.StatusNotFound)
        return
    }
    w.WriteHeader(http.StatusNoContent)
}

func (ep *EntryEndpoint) Update(w http.ResponseWriter, r *http.Request, id int64) {
    var entry model.Entry
    if err := json.NewDecoder(r.Body).Decode(&entry); err != nil {
        http.Error(w, "ungültige Daten", http.StatusBadRequest)
        return
    }
    updated, err := ep.Service.Update(id, entry)
    if err != nil {
        http.Error(w, "Eintrag nicht gefunden", http.StatusNotFound)
        return
    }
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(updated)
}

func (ep *EntryEndpoint) Patch(w http.ResponseWriter, r *http.Request, id int64) {
    var patchData map[string]interface{}
    if err := json.NewDecoder(r.Body).Decode(&patchData); err != nil {
        http.Error(w, "ungültige Daten", http.StatusBadRequest)
        return
    }
    updated, err := ep.Service.Patch(id, patchData)
    if err != nil {
        http.Error(w, "Eintrag nicht gefunden", http.StatusNotFound)
        return
    }
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(updated)
}
