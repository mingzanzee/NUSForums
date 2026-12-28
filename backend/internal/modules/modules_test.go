package modules

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type fakeStore struct{ created []Module }

func (s *fakeStore) Create(_ context.Context, code, name string) (Module, error) {
	for _, module := range s.created {
		if module.Code == code {
			return Module{}, ErrDuplicateCode
		}
	}
	module := Module{ID: int64(len(s.created) + 1), Code: code, Name: name}
	s.created = append(s.created, module)
	return module, nil
}
func (s *fakeStore) List(context.Context) ([]Module, error) { return s.created, nil }

func TestCreateModule(t *testing.T) {
	store := &fakeStore{created: []Module{}}
	handler := Handler{Store: store}
	for _, tc := range []struct {
		body   string
		status int
	}{
		{`{"code":" cs1010 ","name":" Programming "}`, http.StatusCreated},
		{`{"code":"CS1010","name":"Duplicate"}`, http.StatusConflict},
		{`{"code":"bad code","name":"Invalid"}`, http.StatusBadRequest},
		{`{"code":"CS2030","name":" "}`, http.StatusBadRequest},
		{`{"code":"CS2030","name":"Programming","extra":true}`, http.StatusBadRequest},
		{`{"code":"CS2030","name":"Programming"} {}`, http.StatusBadRequest},
	} {
		response := httptest.NewRecorder()
		handler.Create(response, httptest.NewRequest(http.MethodPost, "/api/modules", strings.NewReader(tc.body)))
		if response.Code != tc.status {
			t.Errorf("body %s: got %d, want %d", tc.body, response.Code, tc.status)
		}
	}
	if len(store.created) != 1 || store.created[0].Code != "CS1010" || store.created[0].Name != "Programming" {
		t.Fatalf("unexpected stored modules: %+v", store.created)
	}
	response := httptest.NewRecorder()
	handler.List(response, httptest.NewRequest(http.MethodGet, "/api/modules", nil))
	var result []Module
	if response.Code != http.StatusOK || json.Unmarshal(response.Body.Bytes(), &result) != nil || len(result) != 1 {
		t.Fatalf("unexpected list response: %s", response.Body.String())
	}
}
