package main

import (
	"context"
	"database/sql"
	"log"
	"net/http"
	"os"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"nusforums/backend/internal/comments"
	"nusforums/backend/internal/modules"
	"nusforums/backend/internal/postgres"
)

// main connects to PostgreSQL using DATABASE_URL, registers the module API routes,
// and starts the HTTP server used by the frontend.
func main() {
	// Keep the connection address outside the code so each environment can configure it.
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		log.Fatal("DATABASE_URL is required")
	}
	db, err := sql.Open("pgx", databaseURL)
	if err != nil {
		log.Fatalf("open database: %v", err)
	}
	defer db.Close()
	// Check the database connection at startup, with a timeout instead of waiting forever.
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		log.Fatalf("connect to database: %v", err)
	}
	// Give the HTTP handlers database-backed stores, then map each method and URL to a handler.
	handler := modules.Handler{Store: postgres.ModuleStore{DB: db}}
	commentHandler := comments.Handler{Store: postgres.CommentStore{DB: db}}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/posts/{postId}/comments", commentHandler.List)
	mux.HandleFunc("POST /api/posts/{postId}/comments", commentHandler.Create)
	mux.HandleFunc("GET /api/modules", handler.List)
	mux.HandleFunc("GET /api/modules/{code}/posts", handler.ListPosts)
	mux.HandleFunc("POST /api/modules/{code}/posts", handler.CreatePost)
	mux.HandleFunc("POST /api/modules", handler.Create)
	// Listen for frontend API requests; Vite forwards /api here during development.
	server := &http.Server{Addr: ":8080", Handler: mux, ReadHeaderTimeout: 5 * time.Second}
	log.Printf("API listening on %s", server.Addr)
	log.Fatal(server.ListenAndServe())
}
