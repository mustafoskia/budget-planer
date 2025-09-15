package model

type Entry struct {
    ID          int64   `json:"id"`
    Date        string  `json:"date"`
    Description string  `json:"description"`
    Amount      float64 `json:"amount"`
    Category    string  `json:"category"`
}
