package comments

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

type Comment struct {
	ID        int64     `json:"id"`
	PostID    int64     `json:"postId"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"createdAt"`
}

var ErrPostNotFound = errors.New("post not found")

type Repository interface {
	ListByPost(context.Context, int64) ([]Comment, error)
	Create(context.Context, int64, string) (Comment, error)
}

type Handler struct{ Store Repository }

// postID reads and validates the post identifier from a comment API URL.
func postID(r *http.Request) (int64, error) {
	// PathValue extracts {postId} from the URL; reject IDs that are not positive integers.
	id, err := strconv.ParseInt(r.PathValue("postId"), 10, 64)
	if err != nil || id <= 0 {
		return 0, errors.New("invalid post ID")
	}
	return id, nil
}

// List returns the comments for a post, or 404 if the post does not exist.
func (h Handler) List(w http.ResponseWriter, r *http.Request) {
	id, err := postID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "Invalid post ID.")
		return
	}
	// Ask the repository for this post’s comments; an empty slice means no comments yet.
	result, err := h.Store.ListByPost(r.Context(), id)
	if errors.Is(err, ErrPostNotFound) {
		writeError(w, http.StatusNotFound, "Post not found.")
		return
	}
	if err != nil {
		log.Printf("list comments: %v", err)
		writeError(w, http.StatusInternalServerError, "Could not load comments.")
		return
	}
	writeJSON(w, http.StatusOK, result)
}

// Create validates a comment submitted by the frontend and saves it for a post.
func (h Handler) Create(w http.ResponseWriter, r *http.Request) {
	id, err := postID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, "Invalid post ID.")
		return
	}
	// Bound the body and decode the expected JSON object.
	r.Body = http.MaxBytesReader(w, r.Body, 8192)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	var input struct {
		Content string `json:"content"`
	}
	if err := decoder.Decode(&input); err != nil {
		writeBodyError(w, err)
		return
	}
	// Make sure the request contains only one JSON object.
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		writeBodyError(w, err)
		return
	}
	// Reject empty or overly long comments before accessing the database.
	content := strings.TrimSpace(input.Content)
	if content == "" || utf8.RuneCountInString(content) > 300 {
		writeError(w, http.StatusBadRequest, "Comment must be 1–300 characters.")
		return
	}
	// Save the comment using its post ID; the store reports when the post is missing.
	comment, err := h.Store.Create(r.Context(), id, content)
	if errors.Is(err, ErrPostNotFound) {
		writeError(w, http.StatusNotFound, "Post not found.")
		return
	}
	if err != nil {
		log.Printf("create comment: %v", err)
		writeError(w, http.StatusInternalServerError, "Could not create comment.")
		return
	}
	writeJSON(w, http.StatusCreated, comment)
}

// writeBodyError reports malformed JSON or a request body that exceeds the limit.
func writeBodyError(w http.ResponseWriter, err error) {
	var maxErr *http.MaxBytesError
	if errors.As(err, &maxErr) {
		writeError(w, http.StatusRequestEntityTooLarge, "Request body is too large.")
		return
	}
	writeError(w, http.StatusBadRequest, "Expected a single JSON object with content.")
}

// writeError sends a JSON error message to the client.
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

// writeJSON writes a JSON response and logs any response-writing failure.
func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("write JSON response: %v", err)
	}
}
