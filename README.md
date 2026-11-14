# Josh’s Grand Todo List

A small self-hosted to-do list for personal projects. Headings hold checklists of subtasks, and the whole list is stored on your own server, so the same list shows up on your phone and your computer. There are no accounts, no database and no external services.

## Features

- Headings with a checklist of subtasks. Add, rename, edit and delete anything from the page.
- **Important** section at the top. Mark a subtask with `!` and it moves there.
- **Due dates.** A task due within 7 days (or overdue) is marked important automatically.
- **Completed** page. Ticked tasks move there with the date and time they were finished, and can be unticked to bring them back.
- Undo after deleting or completing something.
- Works on phones and desktops, follows light and dark mode, and can be added to a phone home screen as an app.
- The list is stored in one JSON file on the server. Out-of-date tabs are detected, so one device can’t silently overwrite another.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The whole front end (HTML, CSS and JavaScript in one file) |
| `server.js` | Tiny Node server with no dependencies: serves the page and saves the list |
| `docker-compose.yml` | Example Portainer/Docker stack |
| `favicon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest` | Icon and home-screen app settings |

## Running it

### With Docker or Portainer

1. Copy every file except `docker-compose.yml` into `/srv/todo/app` on the server.
2. Deploy `docker-compose.yml` as a stack (in Portainer: Stacks, Add stack, Web editor), or run `docker compose up -d`.
3. Open `http://your-server:3000`.

The compose file uses the stock `node:22-alpine` image and mounts two host folders, so there is nothing to build. Change the paths if you keep things elsewhere.

### With Node directly

Node 18 or newer is needed.

```
node server.js
```

Then open `http://localhost:3000`. The list is saved in `data/todo.json` next to the script.

## Settings

Set these as environment variables.

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | Port to listen on |
| `DATA_FILE` | `./data/todo.json` | Where the list is saved |
| `AUTH_USER`, `AUTH_PASS` | unset | Turns on a browser username/password prompt when both are set |

## Your data

Everything is in the one file named by `DATA_FILE` (`/srv/todo/data/todo.json` in the example stack). Back that file up and you have backed up the whole list. It sits outside this repository, so your tasks are never uploaded here.

## Security

There is no login unless you set `AUTH_USER` and `AUTH_PASS`. Keep it on your home network or behind a VPN. If you put it on the internet, set a password, serve it over HTTPS (for example behind a reverse proxy), and don’t commit real passwords to this repository.

## Updating

Replace the changed files in `/srv/todo/app` and restart the container. The app files are mounted into the container, so the stack doesn’t need redeploying.

## How it works

The server has two endpoints: `GET /api/data` returns the list, and `PUT /api/data` replaces it. Each save carries the revision number the page last saw. If another device has saved since, the server answers `409` and the page reloads the latest list instead of overwriting it. The page also refreshes itself when you return to the tab and once a minute while it is open.
