package postgres

import (
	"context"
	"database/sql"
	"errors"

	"github.com/jackc/pgx/v5/pgconn"
	"nusforums/backend/internal/modules"
)

type ModuleStore struct{ DB *sql.DB }

func (s ModuleStore) Create(ctx context.Context, code, name string) (modules.Module, error) {
	var module modules.Module
	err := s.DB.QueryRowContext(ctx, `INSERT INTO modules (code, name) VALUES ($1, $2) RETURNING id, code, name, created_at`, code, name).Scan(&module.ID, &module.Code, &module.Name, &module.CreatedAt)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" && pgErr.ConstraintName == "modules_code_key" {
		return modules.Module{}, modules.ErrDuplicateCode
	}
	return module, err
}

func (s ModuleStore) List(ctx context.Context) ([]modules.Module, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT id, code, name, created_at FROM modules ORDER BY code`)
	if err != nil {
		return nil, err
	}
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
