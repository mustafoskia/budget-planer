# Budget-Planer (Go + Frontend) — README

Eine einfache Budget-App mit **Go-Backend** (REST/JSON) und **statischem Frontend** (HTML/CSS/JS).  
Features:
- Einträge (Einnahmen/Ausgaben) **anlegen, anzeigen, bearbeiten, löschen**
- **Monatsauswertung** (aktueller Monat)
- **Jahresübersicht** mit Year-Picker (12-Monats-Balkendiagramm)
- Datenhaltung in **`budget.json`**
- Saubere Architektur wie die Reminder-App: **api/server → api/endpoint → api/service → repository → model**

---

## Verzeichnisstruktur

```
.
├─ api/
│  ├─ endpoint/         # HTTP-Endpoints (Handler)
│  ├─ server/           # mux/cors, Routing, Start
│  └─ service/          # Fachlogik (Use-Cases)
├─ model/               # Datenmodell (Entry)
├─ repository/          # JsonFileRepository (CRUD auf budget.json)
├─ frontend/            # index.html, app.js, styles.css
├─ budget.json          # Persistenz (JSON-Array, initial: [])
├─ main.go              # Einstiegspunkt
├─ Dockerfile           # Go-Backend Build (Multi-Stage)
├─ docker-compose.yml   # Backend + Nginx (Frontend + Reverse-Proxy)
└─ nginx/nginx.conf     # Nginx-Config (servt frontend/, proxyt /api → backend)
```

---

## Voraussetzungen

- **Go** (falls lokal starten): 1.24.x (oder passe Dockerfile/go.mod entsprechend an)
- **Docker Desktop** (optional, für Compose-Start)
- **Port 8080** (Frontend via Nginx) und **8081** (Backend direkt) frei

---

## Starten

### Variante A — lokal (ohne Docker)

1) Im Projekt-Root einmalig:
```bash
go mod init budget-planer
go get github.com/gorilla/mux
go get github.com/rs/cors
```

2) Start:
```bash
go run main.go
```
- Backend läuft auf **http://localhost:8080**
- Öffne `frontend/index.html` im Browser **direkt** (Doppelklick) **oder** per kleinem Webserver.
  - Tipp für relative API-URL: In `frontend/app.js` kann `const API_URL = "/api/entries";` verwendet werden, wenn du einen Proxy nutzt. Läuft das Frontend per `file://`, nutze `http://localhost:8080/api/entries`.

> **CORS-Hinweis:** Im Backend ist CORS aktiviert (via `rs/cors`). Beim direkten Öffnen der HTML-Datei können Browser-Policies greifen; in diesem Fall Frontend über einen lokalen Webserver serven (z. B. `python -m http.server 8082`) **oder** Docker-Variante nutzen.

---

### Variante B — Docker Compose (empfohlen für Demo)

1) Sorge dafür, dass **`budget.json`** existiert (leer mit Inhalt `[]`).
2) Im Projekt-Root:
```bash
docker compose up --build
```
- Frontend & API via Nginx: **http://localhost:8080**
- Backend-API direkt (z. B. Postman): **http://localhost:8081**

> In `frontend/app.js` am besten die **relative URL** nutzen:
> ```js
> const API_URL = "/api/entries";
> ```
> Dann funktioniert das Frontend im Compose-Setup ohne Anpassung.

---

## API-Dokumentation

**Base-URL (lokal, ohne Nginx):** `http://localhost:8080`  
**Base-URL (Compose, über Nginx):** `http://localhost:8080` (Nginx proxyt `/api` intern weiter)  
**Direkt zum Backend (Compose):** `http://localhost:8081`

### Ressourcen
- **Entry**
  ```json
  {
    "id": 1,
    "date": "2025-07-12",        // ISO-Datum (YYYY-MM-DD)
    "description": "Miete",
    "amount": 1200.00,
    "category": "Einnahmen" | "Ausgaben"
  }
  ```

### Endpunkte

| Methode | Pfad                 | Beschreibung                           | Request-Body         | Antwort (200/201)          |
|--------:|----------------------|----------------------------------------|----------------------|----------------------------|
|   GET   | `/api/entries`       | Alle Einträge listen                   | —                    | `[]Entry`                  |
|  POST   | `/api/entries`       | Neuen Eintrag anlegen                  | `Entry` ohne `id`    | `Entry` (mit `id`) — 201   |
| DELETE  | `/api/entries/{id}`  | Eintrag löschen                        | —                    | — (204 No Content)         |
|   PUT   | `/api/entries/{id}`  | Eintrag **komplett** ersetzen          | `Entry` ohne `id`    | `Entry`                    |
|  PATCH  | `/api/entries/{id}`  | Eintrag **teilweise** aktualisieren    | `{ Feld: Wert }`     | `Entry`                    |

**Statuscodes:**
- `200 OK`, `201 Created`, `204 No Content`
- `400 Bad Request` (ungültige Daten/ID)
- `404 Not Found` (ID existiert nicht)
- `500 Internal Server Error` (I/O, Speichern etc.)

---

## Beispiele (cURL)

> **Hinweis:** Für Compose mit Nginx nutze `http://localhost:8080`.  
> Für direkten Backend-Zugriff (Compose) nutze `http://localhost:8081`.

### Alle Einträge
```bash
curl http://localhost:8080/api/entries
```

### Anlegen (POST)
```bash
curl -X POST http://localhost:8080/api/entries   -H "Content-Type: application/json"   -d '{
    "date": "2025-09-15",
    "description": "Gehalt",
    "amount": 4200.00,
    "category": "Einnahmen"
  }'
```

### Bearbeiten (PUT)
```bash
curl -X PUT http://localhost:8080/api/entries/1   -H "Content-Type: application/json"   -d '{
    "date": "2025-09-15",
    "description": "Miete September",
    "amount": 1350.00,
    "category": "Ausgaben"
  }'
```

### Teilaktualisierung (PATCH)
```bash
curl -X PATCH http://localhost:8080/api/entries/1   -H "Content-Type: application/json"   -d '{ "amount": 1300.00 }'
```

### Löschen
```bash
curl -X DELETE http://localhost:8080/api/entries/1
```

---

## Frontend – Hinweise

- **Tabelle** zeigt neueste Einträge zuerst; Datum im Format **tt.mm.jjjj**.
- **Monats-Summary** addiert Einnahmen/Ausgaben des **aktuellen Monats**.
- **Jahresübersicht**:
  - Year-Picker (Dropdown) aus allen in den Daten vorkommenden Jahren.
  - Summen Einnahmen/Ausgaben/Saldo für das gewählte Jahr.
  - Balkendiagramm (Chart.js) mit 12 Monaten (fehlende Monate = 0).

**API-URL im Frontend (`frontend/app.js`):**
- Für Compose/Nginx: **`const API_URL = "/api/entries";`**
- Für direkten lokalen Start (ohne Nginx): **`const API_URL = "http://localhost:8080/api/entries";`**

---

## Datenhaltung & Concurrency

- Persistenz in **`budget.json`** (JSON-Array).  
- **Repository** schützt Datei-Zugriffe mit `sync.Mutex`.  
- IDs werden automatisch inkrementiert.

---

## Troubleshooting

- **Port belegt**: Passe Ports in `docker-compose.yml` an (z. B. `8080` → `8085`).
- **CORS-Fehler** beim Öffnen der HTML-Datei:  
  - Frontend über Webserver/Nginx serven **oder** CORS im Backend aktiv (ist bereits konfiguriert).
- **Docker Build scheitert wegen Go-Version**:  
  - Dockerfile auf **golang:1.24.x** setzen **oder** `go.mod` anpassen (`go 1.22`).

---

Viel Erfolg mit deinem Budget-Planer!
