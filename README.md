# Budget-Planer (Go, Reminder-Style Architektur, mux/cors)

## Starten

1. Go 1.18+ installieren
2. Im Projektordner (nach dem Entpacken):

   ```sh
   go mod init budget-planer
   go get github.com/gorilla/mux
   go get github.com/rs/cors
   go run main.go
   ```

## API-Endpunkte

- GET    /api/entries
- POST   /api/entries
- DELETE /api/entries/{id}
- PUT    /api/entries/{id}
- PATCH  /api/entries/{id}

## Datenhaltung

- Daten in `budget.json` (im selben Ordner)

## Struktur

- **model/**: Datentypen
- **repository/**: Datenhaltung
- **api/service/**: Business-Logik
- **api/endpoint/**: HTTP-Handler
- **api/server/**: Serverstart & Routing (mit mux/cors)
- **frontend/**: index.html, app.js, styles.css
- **main.go**: Startpunkt

## CORS

Das Backend ist für Frontend-Zugriffe vorbereitet.

## Frontend

- Öffne `frontend/index.html` im Browser.
