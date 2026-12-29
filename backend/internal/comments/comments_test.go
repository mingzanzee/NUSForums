package comments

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
	comments []Comment
	fail     bool
}

// ListByPost returns test comments for post 1 and reports missing posts.
func (s *fakeStore) ListByPost(_ context.Context, id int64) ([]Comment, error) {
	if s.fail {
		return nil, errors.New("database unavailable")
	}
	if id != 1 {
		return nil, ErrPostNotFound
	}
	return s.comments, nil
}

// Create adds a test comment to post 1 without connecting to PostgreSQL.
func (s *fakeStore) Create(_ context.Context, id int64, content string) (Comment, error) {
	if s.fail {
		return Comment{}, errors.New("database unavailable")
	}
	if id != 1 {
		return Comment{}, ErrPostNotFound
	}
	comment := Comment{ID: int64(len(s.comments) + 1), PostID: id, Content: content}
	s.comments = append(s.comments, comment)
	return comment, nil
}

// TestCommentEndpoints checks creation, listing, validation and missing-post errors.
func TestCommentEndpoints(t *testing.T) {
	store := &fakeStore{comments: []Comment{}}
	handler := Handler{Store: store}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/posts/{postId}/comments", handler.List)
	mux.HandleFunc("POST /api/posts/{postId}/comments", handler.Create)
	cases := []struct {
		method, path, body string
		status             int
	}{
		{"POST", "/api/posts/1/comments", `{"content":"  Helpful answer!  "}`, http.StatusCreated},
		{"POST", "/api/posts/1/comments", `{"content":" "}`, http.StatusBadRequest},
		{"POST", "/api/posts/1/comments", `{"content":"` + strings.Repeat("x", 301) + `"}`, http.StatusBadRequest},
		{"POST", "/api/posts/1/comments", `{"content":"ok","other":1}`, http.StatusBadRequest},
		{"POST", "/api/posts/1/comments", `{"content":"ok"} {}`, http.StatusBadRequest},
		{"POST", "/api/posts/1/comments", `{"content":"` + strings.Repeat("x", 8192) + `"}`, http.StatusRequestEntityTooLarge},
		{"POST", "/api/posts/2/comments", `{"content":"ok"}`, http.StatusNotFound},
		{"GET", "/api/posts/2/comments", "", http.StatusNotFound},
		{"GET", "/api/posts/invalid/comments", "", http.StatusBadRequest},
	}
	for _, tc := range cases {
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, httptest.NewRequest(tc.method, tc.path, strings.NewReader(tc.body)))
		if response.Code != tc.status {
			t.Errorf("%s %s: got %d, want %d", tc.method, tc.path, response.Code, tc.status)
		}
	}
	response := httptest.NewRecorder()
	mux.ServeHTTP(response, httptest.NewRequest("GET", "/api/posts/1/comments", nil))
	var result []Comment
	if response.Code != http.StatusOK || json.Unmarshal(response.Body.Bytes(), &result) != nil || len(result) != 1 || result[0].PostID != 1 || result[0].Content != "Helpful answer!" {
		t.Fatalf("unexpected comments: %s", response.Body.String())
	}
	store.fail = true
	response = httptest.NewRecorder()
	mux.ServeHTTP(response, httptest.NewRequest("GET", "/api/posts/1/comments", nil))
	if response.Code != http.StatusInternalServerError || strings.Contains(response.Body.String(), "database unavailable") {
		t.Fatalf("unexpected storage failure: %s", response.Body.String())
	}
}
