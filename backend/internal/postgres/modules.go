package postgres

import (
	"context"
	"database/sql"
	"errors"

	"github.com/jackc/pgx/v5/pgconn"

	"nusforums/backend/internal/modules"
)

type ModuleStore struct{ DB *sql.DB }

// Create inserts a module into PostgreSQL for the module creation handler.
// It depends on the modules table and reports duplicate codes to the handler.
func (s ModuleStore) Create(ctx context.Context, code, name string) (modules.Module, error) {
	var module modules.Module
	// Parameter placeholders keep user input separate from the SQL statement.
	// RETURNING gives the saved fields back to the API without another query.
	err := s.DB.QueryRowContext(ctx, `
		INSERT INTO modules (code, name)
		VALUES ($1, $2)
		RETURNING id, code, name, created_at`, code, name,
	).Scan(&module.ID, &module.Code, &module.Name, &module.CreatedAt)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" && pgErr.ConstraintName == "modules_code_key" {
		return modules.Module{}, modules.ErrDuplicateCode
	}
	return module, err
}

// List reads modules from the PostgreSQL modules table for the list handler.
func (s ModuleStore) List(ctx context.Context) ([]modules.Module, error) {
	// Read rows from PostgreSQL; the context lets a cancelled HTTP request stop the query.
	rows, err := s.DB.QueryContext(ctx, `SELECT id, code, name, created_at FROM modules ORDER BY code`)
	if err != nil {
		return nil, err
	}
	// Close the database rows when this function returns, including on errors.
	defer rows.Close()
	result := make([]modules.Module, 0)
	for rows.Next() {
		var module modules.Module
		if err := rows.Scan(&module.ID, &module.Code, &module.Name, &module.CreatedAt); err != nil {
			return nil, err
		}
		result = append(result, module)
	}
	return result, rows.Err()
}

// PostsByCode fetches a module and its posts from PostgreSQL for the module page.
// It returns ErrModuleNotFound when the code does not match a module.
func (s ModuleStore) PostsByCode(ctx context.Context, code string) (modules.ModulePosts, error) {
	var result modules.ModulePosts
	// Find the module first, so an unknown code becomes a 404 instead of an empty list.
	err := s.DB.QueryRowContext(ctx, `
		SELECT id, code, name, created_at FROM modules WHERE code = $1`, code,
	).Scan(&result.Module.ID, &result.Module.Code, &result.Module.Name, &result.Module.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return result, modules.ErrModuleNotFound
	}
	if err != nil {
		return result, err
	}
	rows, err := s.DB.QueryContext(ctx, `
		SELECT id, module_id, title, COALESCE(content, ''), created_at, updated_at
		FROM posts WHERE module_id = $1 ORDER BY created_at DESC, id DESC`, result.Module.ID,
	)
	if err != nil {
		return result, err
	}
	defer rows.Close()
	result.Posts = make([]modules.Post, 0)
	for rows.Next() {
		var post modules.Post
		if err := rows.Scan(&post.ID, &post.ModuleID, &post.Title, &post.Content, &post.CreatedAt, &post.UpdatedAt); err != nil {
			return result, err
		}
		result.Posts = append(result.Posts, post)
	}
	return result, rows.Err()
}

// CreatePost inserts a post into the module identified by code. It returns
// ErrModuleNotFound when no module exists and supplies the saved post to the API.
func (s ModuleStore) CreatePost(ctx context.Context, code, title, content string) (modules.Post, error) {
	var post modules.Post
	// INSERT ... SELECT links the new post to the module found by code in one query.
	err := s.DB.QueryRowContext(ctx, `
		INSERT INTO posts (module_id, title, content)
		SELECT id, $2, $3 FROM modules WHERE code = $1
		RETURNING id, module_id, title, COALESCE(content, ''), created_at, updated_at`,
		code, title, content,
	).Scan(&post.ID, &post.ModuleID, &post.Title, &post.Content, &post.CreatedAt, &post.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return post, modules.ErrModuleNotFound
	}
	return post, err
}
