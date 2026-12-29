package postgres

import (
	"context"
	"database/sql"
	"errors"

	"nusforums/backend/internal/comments"
)

type CommentStore struct{ DB *sql.DB }

// ListByPost reads a post's comments from PostgreSQL, or reports a missing post.
func (s CommentStore) ListByPost(ctx context.Context, postID int64) ([]comments.Comment, error) {
	var exists bool
	if err := s.DB.QueryRowContext(ctx, `SELECT EXISTS(SELECT 1 FROM posts WHERE id = $1)`, postID).Scan(&exists); err != nil {
		return nil, err
	}
	if !exists {
		return nil, comments.ErrPostNotFound
	}
	rows, err := s.DB.QueryContext(ctx, `SELECT id, post_id, content, created_at FROM comments WHERE post_id = $1 ORDER BY created_at, id`, postID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]comments.Comment, 0)
	for rows.Next() {
		var comment comments.Comment
		if err := rows.Scan(&comment.ID, &comment.PostID, &comment.Content, &comment.CreatedAt); err != nil {
			return nil, err
		}
		result = append(result, comment)
	}
	return result, rows.Err()
}

// Create inserts a comment for an existing post and returns the saved record.
func (s CommentStore) Create(ctx context.Context, postID int64, content string) (comments.Comment, error) {
	var comment comments.Comment
	err := s.DB.QueryRowContext(ctx, `INSERT INTO comments (post_id, content) SELECT id, $2 FROM posts WHERE id = $1 RETURNING id, post_id, content, created_at`, postID, content).Scan(&comment.ID, &comment.PostID, &comment.Content, &comment.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return comment, comments.ErrPostNotFound
	}
	return comment, err
}
