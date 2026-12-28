package modules

import (
	"context"
	"encoding/json"
	"errors"
	"io"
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

var ErrDuplicateCode = errors.New("module code already exists")
var validCode = regexp.MustCompile(`^[A-Z0-9][A-Z0-9-]*$`)

type Repository interface {
	Create(context.Context, string, string) (Module, error)
	List(context.Context) ([]Module, error)
}
type Handler struct{ Store Repository }

func (h Handler) Create(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	var input struct {
		Code string `json:"code"`
		Name string `json:"name"`
	}
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		writeError(w, http.StatusBadRequest, "Expected a JSON object with code and name.")
		return
	}
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		writeError(w, http.StatusBadRequest, "Expected a single JSON object.")
		return
	}
	code, name := strings.ToUpper(strings.TrimSpace(input.Code)), strings.TrimSpace(input.Name)
	if len(code) > 20 || !validCode.MatchString(code) {
		writeError(w, http.StatusBadRequest, "Code must be 1–20 letters, numbers or hyphens, starting with a letter or number.")
		return
	}
	if name == "" || utf8.RuneCountInString(name) > 200 {
		writeError(w, http.StatusBadRequest, "Name must be 1–200 characters.")
		return
	}
	module, err := h.Store.Create(r.Context(), code, name)
	if errors.Is(err, ErrDuplicateCode) {
		writeError(w, http.StatusConflict, "A module with this code already exists.")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Could not create module.")
		return
	}
	writeJSON(w, http.StatusCreated, module)
}
func (h Handler) List(w http.ResponseWriter, r *http.Request) {
	modules, err := h.Store.List(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Could not list modules.")
		return
	}
	writeJSON(w, http.StatusOK, modules)
}
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
