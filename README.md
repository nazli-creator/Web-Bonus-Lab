# Study Tracker

Courses group tasks (`todo` / `doing` / `done`). Stack: React (Vite) served by nginx, Express 5 API, MongoDB (official image), started with one Docker Compose command.

## 1. Run the whole stack (clean clone)

```bash
cp .env.example .env        # then edit .env
docker compose up -d --build
docker compose exec api node seed.js   # optional: sample data, safe to repeat
```

Open **http://localhost:8080** (or the `WEB_PORT` you chose).

Variables in the root `.env`:

| Variable | Meaning |
| --- | --- |
| `MONGO_ROOT_USER` / `MONGO_ROOT_PASSWORD` | MongoDB root account (required; use letters and digits only, the password goes inside a URL) |
| `MONGO_DB` | Database name (default `study-tracker`) |
| `WEB_PORT` | Host port for nginx, the only published port (default `8080`) |
| `NODE_ENV` | Optional, default `production` |

## 2. Development without Docker

You need a MongoDB with authentication reachable from your machine, for example a throw-away container bound to localhost only:

```bash
docker run -d --name st-dev-mongo -p 127.0.0.1:27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=dev -e MONGO_INITDB_ROOT_PASSWORD=devpass mongo:7
```

Server (port 3000):

```bash
cd server
cp .env.example .env   # set MONGODB_URI=mongodb://dev:devpass@localhost:27017/study-tracker?authSource=admin
npm install
npm run dev            # node --watch --env-file=.env server.js
npm run seed           # optional
```

Client (port 5173):

```bash
cd client
npm install
npm run dev            # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:3000` (`client/vite.config.js`), so client code only uses relative `/api/...` URLs. In Docker, nginx does the same job.

**Env loader choice:** Node's built-in `--env-file`. It needs no extra dependency, and the container does not need a `.env` file because Compose passes the variables.

## 3. File organization

```
compose.yaml            three services: nginx, api, mongo
.env.example            variables for Compose
server/
  config.js             ONLY file reading process.env; converts, validates, freezes; exits if MONGODB_URI is missing
  app.js                builds the Express app: json parser, routers, notFound, errorHandler
  server.js             connects to MongoDB first, then listens on 0.0.0.0
  seed.js               idempotent sample data (upserts)
  models/Course.js      Course schema (code upper-cased + unique index)
  models/Task.js        Task schema (status enum, course reference)
  models/toJSON.js      shared toJSON transform (id instead of _id, no __v)
  routes/courses.js     /api/courses router (409 when deleting a course that has tasks)
  routes/tasks.js       /api/tasks router (filters, pagination, 404 for unknown course)
  middleware/HttpError.js     error class with status, message, details
  middleware/notFound.js      unmatched URL -> HttpError 404
  middleware/errorHandler.js  the single place that builds error responses
client/
  nginx.conf            static files + try_files fallback + /api proxy
  Dockerfile            multi-stage: node build, then nginx
  src/api/              request.js (fetch wrapper), courses.js, tasks.js
  src/pages/            TasksPage, CoursesPage, CoursePage, NotFoundPage
  src/components/       TaskForm, TaskItem, Pagination, StatusMessage
```

## 4. Testing evidence

> Paste your own terminal output under each item (the commands are listed).
> Replace `<id>` / `<course-id>` with real ids (`curl -s localhost:8080/api/courses`).

1. `docker compose ps` (only nginx publishes a port)
2. Error rows of Section 3 (use `curl -si` to see the status line):
   - malformed JSON: `curl -si -X POST localhost:8080/api/courses -H 'Content-Type: application/json' -d '{bad'`
   - malformed id: `curl -si localhost:8080/api/courses/abc`
   - unknown id: `curl -si localhost:8080/api/courses/aaaaaaaaaaaaaaaaaaaaaaaa`
   - validation failure: `curl -si -X POST localhost:8080/api/courses -H 'Content-Type: application/json' -d '{"name":"x"}'`
   - duplicate code: `curl -si -X POST localhost:8080/api/courses -H 'Content-Type: application/json' -d '{"name":"Dup","code":"web101"}'`
   - delete course with tasks: `curl -si -X DELETE localhost:8080/api/courses/<course-id>`
   - unknown URL: `curl -si localhost:8080/api/nope`
3. Listing: `curl -s 'localhost:8080/api/tasks?status=done'`, `curl -s 'localhost:8080/api/tasks?course=<course-id>'`, `curl -s 'localhost:8080/api/tasks?page=2&limit=2'`
4. Persistence: create a task, `docker compose down`, `docker compose up -d`, list tasks again. (`docker compose down -v` would additionally delete the named volume, so all database data would be lost.)
5. Client refresh: screenshot/description of refreshing `http://localhost:8080/courses/<id>`
6. Deliberate failure: `docker compose stop api`, `curl -si localhost:8080/api/tasks`, explain the status, `docker compose start api`
7. Authentication: `docker compose exec mongo mongosh --quiet --eval 'db.getSiblingDB("study-tracker").courses.countDocuments()'` (fails: requires authentication), then with `-u <user> -p <password> --authenticationDatabase admin`.

## 5. Reasoning questions

> Draft answers: rewrite them in your own words before submitting.

1. **app.js vs server.js.** `app.js` only builds the Express app and exports it, `server.js` connects to the database and starts listening. Separating them means the app can be imported without opening a port or a DB connection, and startup order (DB first, then listen) lives in one place.
2. **Error handler registered last.** Express runs middleware in registration order, and an error is passed on to the next error-handling middleware that comes after the place where it happened. If the handler were before the routers, errors thrown in routers would never reach it and Express would answer with its default HTML error page.
3. **Refresh on `/courses/:id`.** The browser asks the server for the file `/courses/<id>`, which does not exist on disk, so a plain file server answers 404. React Router only exists after `index.html` is loaded. `try_files $uri /index.html` returns `index.html` for unknown paths, then React Router reads the URL and renders the right page.
4. **`mongo:27017` vs `localhost`.** Each container has its own network namespace, so `localhost` inside the API container is the API container itself, where no MongoDB runs. Compose gives every service a DNS name on the shared network, so `mongo` resolves to the database container.
5. **No published port for the DB.** Without `ports:` only containers on the Compose network can reach the database. A host firewall such as `ufw` is not reliable because Docker writes its own iptables rules for published ports, which can bypass the firewall rules, so the port may be open to the world anyway.
6. **Express vs nginx for the React build.** Express can serve the build with `express.static`, which is simple (one process, one image) but spends Node on static files. nginx is built for static files, caching and proxying, and keeps the API process separate. I would use Express for a tiny project or demo and nginx for anything with real traffic or when it should act as reverse proxy.
7. **`down` vs `down -v`.** `docker compose down` removes containers and networks but keeps named volumes, so the data survives. `down -v` also deletes the named volumes, which wipes the database.

## 6. Self-study notes

**Waiting for MongoDB.** I used both approaches. The `mongo` service has a `healthcheck` (mongosh ping) and the API uses `depends_on: mongo: condition: service_healthy`, so the API container only starts after MongoDB reports healthy. As a second safety net `server.js` exits with a non-zero code if it cannot connect, and `restart: unless-stopped` starts it again.

**Pagination with Mongoose.** `sort({createdAt: -1})` orders the results, `skip((page-1)*limit)` jumps over earlier pages and `limit(n)` returns n documents. `countDocuments(filter)` counts all matches for the `total` field. `limit` needs a maximum because otherwise a client could request every document at once and overload the server and database.

**Compose environment handling.** `environment:` sets variables inside the container directly in `compose.yaml`; `env_file:` loads a whole file of variables into the container; `${VARIABLE}` interpolation is done by Compose itself while reading `compose.yaml`, using the root `.env` (or the shell), and it is how I keep secrets out of the yaml. I use interpolation in `compose.yaml` and no `env_file`, so the container only sees the variables it needs.

## 7. Challenges

- `mongo:8` did not start in my Docker VM (the log said the Linux kernel version is incompatible with that MongoDB build), so the compose file uses `mongo:7`.
- nginx fails to start if `proxy_pass http://api:3000` cannot be resolved at startup; using Docker's resolver with a variable makes it resolve at request time.
- `new: true` is deprecated in Mongoose 9, replaced with `returnDocument: 'after'`.
