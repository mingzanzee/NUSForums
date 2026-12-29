package modules

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

type Module struct {
	ID        int64     `json:"id"`
	Code      string    `json:"code"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"createdAt"`
}

type Post struct {
	ID        int64     `json:"id"`
	ModuleID  int64     `json:"moduleId"`
	Title     string    `json:"title"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type ModulePosts struct {
	Module Module `json:"module"`
	Posts  []Post `json:"posts"`
}

var ErrModuleNotFound = errors.New("module not found")
var ErrDuplicateCode = errors.New("module code already exists")
var validCode = regexp.MustCompile(`^[A-Z0-9][A-Z0-9-]*$`)

type Repository interface {
	Create(context.Context, string, string) (Module, error)
	List(context.Context) ([]Module, error)
	PostsByCode(context.Context, string) (ModulePosts, error)
	CreatePost(context.Context, string, string, string) (Post, error)
}
type Handler struct{ Store Repository }

// Create handles POST /api/modules, validates the request and asks the repository
// to save it. The frontend module creation form calls this endpoint.
func (h Handler) Create(w http.ResponseWriter, r *http.Request) {
	// Limit the request size, then decode JSON while rejecting unexpected fields.
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	var input struct {
		Code string `json:"code"`
		Name string `json:"name"`
	}
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeError(w, http.StatusRequestEntityTooLarge, "Request body is too large.")
			return
		}
		writeError(w, http.StatusBadRequest, "Expected a JSON object with code and name.")
		return
	}
	// A second decode must reach EOF: this rejects a second JSON value.
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeError(w, http.StatusRequestEntityTooLarge, "Request body is too large.")
			return
		}
		writeError(w, http.StatusBadRequest, "Expected a single JSON object.")
		return
	}
	// Normalize the code and validate input on the server, even if the frontend also validates it.
	code, name := strings.ToUpper(strings.TrimSpace(input.Code)), strings.TrimSpace(input.Name)
	if len(code) > 20 || !validCode.MatchString(code) {
		writeError(w, http.StatusBadRequest, "Code must be 1–20 letters, numbers or hyphens, starting with a letter or number.")
		return
	}
	if name == "" || utf8.RuneCountInString(name) > 200 {
		writeError(w, http.StatusBadRequest, "Name must be 1–200 characters.")
		return
	}
	// The repository hides the storage details; the PostgreSQL store implements it.
	module, err := h.Store.Create(r.Context(), code, name)
	if errors.Is(err, ErrDuplicateCode) {
		writeError(w, http.StatusConflict, "A module with this code already exists.")
		return
	}
	if err != nil {
		log.Printf("create module: %v", err)
		writeError(w, http.StatusInternalServerError, "Could not create module.")
		return
	}
	writeJSON(w, http.StatusCreated, module)
}

// List handles GET /api/modules and returns modules from the repository.
// The frontend module list calls this endpoint.
func (h Handler) List(w http.ResponseWriter, r *http.Request) {
	// Fetch the stored modules, then encode them as a JSON response.
	modules, err := h.Store.List(r.Context())
	if err != nil {
		log.Printf("list modules: %v", err)
		writeError(w, http.StatusInternalServerError, "Could not list modules.")
		return
	}
	writeJSON(w, http.StatusOK, modules)
}

// ListPosts returns a module and its posts for the frontend module page.
// The repository fetches both from PostgreSQL using the module code in the URL.
func (h Handler) ListPosts(w http.ResponseWriter, r *http.Request) {
	// Read the module code from the route and normalize it before querying storage.
	code := strings.ToUpper(strings.TrimSpace(r.PathValue("code")))
	if len(code) > 20 || !validCode.MatchString(code) {
		writeError(w, http.StatusBadRequest, "Invalid module code.")
		return
	}
	result, err := h.Store.PostsByCode(r.Context(), code)
	if errors.Is(err, ErrModuleNotFound) {
		writeError(w, http.StatusNotFound, "Module not found.")
		return
	}
	if err != nil {
		log.Printf("list module posts: %v", err)
		writeError(w, http.StatusInternalServerError, "Could not load module posts.")
		return
	}
	writeJSON(w, http.StatusOK, result)
}

// CreatePost handles a module page's post submission, validates the input,
// and asks the repository to save the post in the selected module.
func (h Handler) CreatePost(w http.ResponseWriter, r *http.Request) {
	code := strings.ToUpper(strings.TrimSpace(r.PathValue("code")))
	if len(code) > 20 || !validCode.MatchString(code) {
		writeError(w, http.StatusBadRequest, "Invalid module code.")
		return
	}
	// Read a bounded JSON body; the post content may be empty.
	r.Body = http.MaxBytesReader(w, r.Body, 128*1024)
	var input struct {
		Title   string `json:"title"`
		Content string `json:"content"`
	}
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeError(w, http.StatusRequestEntityTooLarge, "Request body is too large.")
			return
		}
		writeError(w, http.StatusBadRequest, "Expected a JSON object with a title and optional content.")
		return
	}
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeError(w, http.StatusRequestEntityTooLarge, "Request body is too large.")
			return
		}
		writeError(w, http.StatusBadRequest, "Expected a single JSON object.")
		return
	}
	// Validate title and content independently; rune count handles Unicode code points.
	title := strings.TrimSpace(input.Title)
	if title == "" || utf8.RuneCountInString(title) > 200 {
		writeError(w, http.StatusBadRequest, "Title must be 1–200 characters.")
		return
	}
	if utf8.RuneCountInString(input.Content) > 10000 {
		writeError(w, http.StatusBadRequest, "Content must be at most 10,000 characters.")
		return
	}
	// Save against the selected module and map a missing module to HTTP 404.
	post, err := h.Store.CreatePost(r.Context(), code, title, input.Content)
	if errors.Is(err, ErrModuleNotFound) {
		writeError(w, http.StatusNotFound, "Module not found.")
		return
	}
	if err != nil {
		log.Printf("create post: %v", err)
		writeError(w, http.StatusInternalServerError, "Could not create post.")
		return
	}
	writeJSON(w, http.StatusCreated, post)
}

// writeError sends an API error message as JSON using writeJSON.
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

// writeJSON writes a status code and JSON response for the HTTP handlers.
func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("write JSON response: %v", err)
	}
}
