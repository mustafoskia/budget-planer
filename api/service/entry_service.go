package service

import (
    "budget-planer/model"
    "budget-planer/repository"
)

type EntryService struct {
    Repo *repository.JsonFileRepository
}

func (s *EntryService) GetAll() ([]model.Entry, error) {
    return s.Repo.GetAll()
}

func (s *EntryService) Add(entry model.Entry) (model.Entry, error) {
    return s.Repo.Add(entry)
}

func (s *EntryService) Delete(id int64) error {
    return s.Repo.Delete(id)
}

func (s *EntryService) Update(id int64, entry model.Entry) (model.Entry, error) {
    return s.Repo.Update(id, entry)
}

func (s *EntryService) Patch(id int64, patchData map[string]interface{}) (model.Entry, error) {
    return s.Repo.Patch(id, patchData)
}
