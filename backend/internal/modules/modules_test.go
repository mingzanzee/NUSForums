package modules

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type fakeStore struct {
	created []Module
	posts   []Post
}

// Create simulates saving a module and rejecting duplicate codes in handler tests.
// It uses an in-memory slice instead of PostgreSQL.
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

// List returns the test modules from the in-memory fake store.
func (s *fakeStore) List(context.Context) ([]Module, error) { return s.created, nil }

// PostsByCode finds a test module and returns its empty post list without PostgreSQL.
func (s *fakeStore) PostsByCode(_ context.Context, code string) (ModulePosts, error) {
	for _, module := range s.created {
		if module.Code == code {
			return ModulePosts{Module: module, Posts: []Post{}}, nil
		}
	}
	return ModulePosts{}, ErrModuleNotFound
}

// CreatePost saves a post in the fake store for handler tests.
func (s *fakeStore) CreatePost(_ context.Context, code, title, content string) (Post, error) {
	for _, module := range s.created {
		if module.Code == code {
			post := Post{ID: int64(len(s.posts) + 1), ModuleID: module.ID, Title: title, Content: content}
			s.posts = append(s.posts, post)
			return post, nil
		}
	}
	return Post{}, ErrModuleNotFound
}

// TestCreateModule checks the create and list handlers with fake HTTP requests
// and an in-memory store, without requiring the frontend or PostgreSQL.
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

// TestListPosts checks that a module page receives its module or a 404 for an unknown code.
func TestListPosts(t *testing.T) {
	handler := Handler{Store: &fakeStore{created: []Module{{ID: 1, Code: "CS1010", Name: "Programming"}}}}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/modules/{code}/posts", handler.ListPosts)
	for _, tc := range []struct {
		path   string
		status int
	}{
		{"/api/modules/cs1010/posts", http.StatusOK},
		{"/api/modules/CS9999/posts", http.StatusNotFound},
		{"/api/modules/invalid_code/posts", http.StatusBadRequest},
	} {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest(http.MethodGet, tc.path, nil))
		if response.Code != tc.status {
			t.Errorf("%s: got %d, want %d", tc.path, response.Code, tc.status)
		}
		if tc.status == http.StatusOK {
			var result ModulePosts
			if err := json.Unmarshal(response.Body.Bytes(), &result); err != nil || result.Module.Code != "CS1010" || result.Posts == nil {
				t.Fatalf("unexpected response: %s", response.Body.String())
			}
		}
	}
}

// failingStore simulates a database failure without connecting to PostgreSQL.
type failingStore struct{}

// Create reports the simulated storage failure to the create handler.
func (failingStore) Create(context.Context, string, string) (Module, error) {
	return Module{}, errors.New("database unavailable")
}

// List reports the simulated storage failure to the list handler.
func (failingStore) List(context.Context) ([]Module, error) {
	return nil, errors.New("database unavailable")
}

// PostsByCode reports the simulated storage failure to the posts handler.
func (failingStore) PostsByCode(context.Context, string) (ModulePosts, error) {
	return ModulePosts{}, errors.New("database unavailable")
}

// CreatePost reports a simulated database error for post creation tests.
func (failingStore) CreatePost(context.Context, string, string, string) (Post, error) {
	return Post{}, errors.New("database unavailable")
}

// TestRequestErrors checks that malformed and oversized requests and storage
// failures return useful status codes without exposing internal errors.
func TestRequestErrors(t *testing.T) {
	handler := Handler{Store: failingStore{}}
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/modules", handler.Create)
	mux.HandleFunc("GET /api/modules", handler.List)
	mux.HandleFunc("GET /api/modules/{code}/posts", handler.ListPosts)
	cases := []struct {
		method, path, body string
		status             int
	}{
		{http.MethodPost, "/api/modules", `{`, http.StatusBadRequest},
		{http.MethodPost, "/api/modules", `{"code":"CS1010","name":"` + strings.Repeat("a", 4096) + `"}`, http.StatusRequestEntityTooLarge},
		{http.MethodPost, "/api/modules", `{"code":"CS1010","name":"Programming"}`, http.StatusInternalServerError},
		{http.MethodGet, "/api/modules", "", http.StatusInternalServerError},
		{http.MethodGet, "/api/modules/CS1010/posts", "", http.StatusInternalServerError},
	}
	for _, tc := range cases {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest(tc.method, tc.path, strings.NewReader(tc.body)))
		if response.Code != tc.status {
			t.Errorf("%s %s: got %d, want %d", tc.method, tc.path, response.Code, tc.status)
		}
		var body map[string]string
		if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil || body["error"] == "" {
			t.Errorf("invalid error response: %s", response.Body.String())
		}
		if strings.Contains(response.Body.String(), "database unavailable") {
			t.Errorf("response exposed internal error: %s", response.Body.String())
		}
	}
}

// TestCreatePost checks module ownership, validation, optional content, and storage errors.
func TestCreatePost(t *testing.T) {
	store := &fakeStore{created: []Module{{ID: 1, Code: "CS1010", Name: "Programming"}, {ID: 2, Code: "CS2030", Name: "Software"}}}
	mux := http.NewServeMux()
	handler := Handler{Store: store}
	mux.HandleFunc("POST /api/modules/{code}/posts", handler.CreatePost)
	cases := []struct {
		path, body string
		status     int
	}{
		{"/api/modules/cs1010/posts", `{"title":" Hello "}`, http.StatusCreated},
		{"/api/modules/CS2030/posts", `{"title":"Question","content":"Details"}`, http.StatusCreated},
		{"/api/modules/CS1010/posts", `{"title":"  "}`, http.StatusBadRequest},
		{"/api/modules/CS1010/posts", `{"title":"` + strings.Repeat("a", 201) + `"}`, http.StatusBadRequest},
		{"/api/modules/CS1010/posts", `{"title":"x","content":"` + strings.Repeat("a", 10001) + `"}`, http.StatusBadRequest},
		{"/api/modules/CS1010/posts", `{"title":"x","other":1}`, http.StatusBadRequest},
		{"/api/modules/CS1010/posts", `{"title":"x"} {}`, http.StatusBadRequest},
		{"/api/modules/CS9999/posts", `{"title":"x"}`, http.StatusNotFound},
	}
	for _, tc := range cases {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest(http.MethodPost, tc.path, strings.NewReader(tc.body)))
		if response.Code != tc.status {
			t.Errorf("%s: got %d, want %d: %s", tc.body, response.Code, tc.status, response.Body.String())
		}
	}
	if len(store.posts) != 2 || store.posts[0].Title != "Hello" || store.posts[0].Content != "" || store.posts[0].ModuleID != 1 || store.posts[1].ModuleID != 2 || store.posts[1].Content != "Details" {
		t.Fatalf("unexpected posts: %+v", store.posts)
	}
	failed := Handler{Store: failingStore{}}
	request := httptest.NewRequest(http.MethodPost, "/api/modules/CS1010/posts", strings.NewReader(`{"title":"x"}`))
	request.SetPathValue("code", "CS1010")
	response := httptest.NewRecorder()
	failed.CreatePost(response, request)
	if response.Code != http.StatusInternalServerError || strings.Contains(response.Body.String(), "database unavailable") {
		t.Fatalf("unexpected failure: %d %s", response.Code, response.Body.String())
	}
}
