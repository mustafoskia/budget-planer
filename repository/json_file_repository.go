package repository

import (
    "encoding/json"
    "os"
    "sync"
    "budget-planer/model"
    "errors"
)

type JsonFileRepository struct {
    filename string
    mu       sync.Mutex
    entries  []model.Entry
    nextID   int64
}

func NewJsonFileRepository(filename string) (*JsonFileRepository, error) {
    repo := &JsonFileRepository{
        filename: filename,
        entries:  []model.Entry{},
        nextID:   1,
    }
    if _, err := os.Stat(filename); err == nil {
        data, err := os.ReadFile(filename)
        if err != nil {
            return nil, err
        }
        if len(data) > 0 {
            if err := json.Unmarshal(data, &repo.entries); err != nil {
                return nil, err
            }
            for _, e := range repo.entries {
                if e.ID >= repo.nextID {
                    repo.nextID = e.ID + 1
                }
            }
        }
    }
    return repo, nil
}

func (r *JsonFileRepository) save() error {
    data, err := json.MarshalIndent(r.entries, "", "  ")
    if err != nil {
        return err
    }
    return os.WriteFile(r.filename, data, 0644)
}

func (r *JsonFileRepository) GetAll() ([]model.Entry, error) {
    r.mu.Lock()
    defer r.mu.Unlock()
    return r.entries, nil
}

func (r *JsonFileRepository) Add(entry model.Entry) (model.Entry, error) {
    r.mu.Lock()
    defer r.mu.Unlock()
    entry.ID = r.nextID
    r.nextID++
    r.entries = append(r.entries, entry)
    err := r.save()
    return entry, err
}

func (r *JsonFileRepository) Delete(id int64) error {
    r.mu.Lock()
    defer r.mu.Unlock()
    for i, e := range r.entries {
        if e.ID == id {
            r.entries = append(r.entries[:i], r.entries[i+1:]...)
            return r.save()
        }
    }
    return errors.New("eintrag nicht gefunden")
}

func (r *JsonFileRepository) Update(id int64, updated model.Entry) (model.Entry, error) {
    r.mu.Lock()
    defer r.mu.Unlock()
    for i, e := range r.entries {
        if e.ID == id {
            updated.ID = id
            r.entries[i] = updated
            err := r.save()
            return updated, err
        }
    }
    return model.Entry{}, errors.New("eintrag nicht gefunden")
}

func (r *JsonFileRepository) Patch(id int64, patchData map[string]interface{}) (model.Entry, error) {
    r.mu.Lock()
    defer r.mu.Unlock()
    for i, e := range r.entries {
        if e.ID == id {
            if date, ok := patchData["date"].(string); ok {
                e.Date = date
            }
            if desc, ok := patchData["description"].(string); ok {
                e.Description = desc
            }
            if amount, ok := patchData["amount"].(float64); ok {
                e.Amount = amount
            }
            if cat, ok := patchData["category"].(string); ok {
                e.Category = cat
            }
            r.entries[i] = e
            err := r.save()
            return e, err
        }
    }
    return model.Entry{}, errors.New("eintrag nicht gefunden")
}
