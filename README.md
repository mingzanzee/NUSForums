# NUSForums

A module forum with a Vite, React and TypeScript frontend and a Go REST API. PostgreSQL stores the data.

## Run locally

You need Node.js, Go 1.23 or newer, and PostgreSQL. Start your local PostgreSQL server (for example, in Postgres.app) and create the `nusforums` database. Apply the SQL files in `backend/migrations` in order. If using Docker instead, start PostgreSQL from the repository root:

```sh
docker compose up -d
```

On the first start of a fresh database, Compose runs the SQL files in `backend/migrations`. The data persists in a Docker volume. If using an existing PostgreSQL database instead, apply that SQL migration yourself before starting the server. The credentials in Compose are for local development only.

In a second terminal, start the API:

```sh
cd backend
# Use your local PostgreSQL username and database; this example uses your OS username.
export DATABASE_URL="postgres://$USER@localhost:5432/nusforums?sslmode=disable"
go mod tidy
go run ./cmd/server
```

In another terminal, start the frontend:

```sh
npm install
npm run dev
```

Vite forwards `/api` requests to the backend at `localhost:8080`. Open **Modules** in the frontend to view or create modules. The API and database must be running.

## Module API

- `GET /api/modules` returns a JSON array of modules.
- `POST /api/modules` accepts a JSON object with `code` and `name` and returns the new module. Codes are normalized to uppercase and must be unique.
- `GET /api/modules/{code}/posts` returns a module and its posts, or 404 if the module does not exist.
- `POST /api/modules/{code}/posts` creates a post with a required `title` and optional `content`.
- `GET /api/posts/{postId}/comments` lists a post’s comments.
- `POST /api/posts/{postId}/comments` creates a comment with `content` (1–300 characters).

Example:

```sh
curl -X POST http://localhost:8080/api/modules \
  -H 'Content-Type: application/json' \
  -d '{"code":"CS1010","name":"Programming Methodology"}'
curl http://localhost:8080/api/modules
```

The API currently has no authentication or authorization: anyone who can reach it can create modules, posts and comments. Add access control before exposing it to real users. Module posts can be created and viewed; comments can be added to posts. Accounts, votes and polls are not implemented yet. Run backend tests with `cd backend && go test ./...`, and build the frontend with `npm run build`.
