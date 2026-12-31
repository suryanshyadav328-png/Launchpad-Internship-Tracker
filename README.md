# Launchpad — Internship Application Tracker

A full-stack learning project that helps students organize internship applications by company, role, status, and date. Built with AI assistance as a starter for practicing JavaScript, HTTP, REST APIs, and SQL.

## Features

- Add, edit, view and delete application records.
- Track saved opportunities, applications, interviews, offers and rejections.
- Search and filter the pipeline; see live status counts.
- Store records in a persistent SQLite database.
- Validate API requests and return meaningful HTTP error responses.
- Integration tests cover CRUD, invalid input and persistence across restarts.

## Tech stack

Vanilla JavaScript · HTML · CSS · Node.js 24+ · SQLite (`node:sqlite`) · Native HTTP server · Node test runner

Zero external package dependencies. The native HTTP server exposes the mechanics of REST before moving on to frameworks such as Express.

## Getting started

Install **Node.js 24 or newer**, clone the repository, then run:

```bash
npm start
```

Open http://127.0.0.1:3000. The database is created automatically in the ignored `data/` directory. Run tests:

```bash
npm test
```

## REST API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/applications | List applications |
| GET | /api/applications/:id | Read one application |
| POST | /api/applications | Create an application |
| PUT | /api/applications/:id | Update an application |
| DELETE | /api/applications/:id | Delete an application |

Example JSON for POST or PUT:

```json
{
  "company": "Example Labs",
  "role": "Software Engineering Intern",
  "status": "Applied",
  "applied_date": "2026-12-31",
  "notes": "Prepare for the technical interview."
}
```

The application uses prepared SQL statements instead of building SQL strings from user input.

## Learn the architecture

```text
Browser UI → fetch() → HTTP routes → validation → SQLite
                     ← JSON response ←
```

1. Trace the POST request in `public/app.js`.
2. Follow the validation and INSERT query in `server.mjs`.
3. Inspect the returned JSON and the UI refresh.
4. Run the integration tests, then implement one enhancement yourself.

## Limitations and next steps

This is a single-user local learning application. There is no authentication, multi-user authorization or internet deployment; it binds to localhost. Use sample data when demonstrating it publicly. Suggested extensions: migrate to Express, add pagination, build a login system, and add deployment-safe configuration.
