# BioZone website

The public website and its dashboard.

- `frontend/` React and Vite. The public pages, and the dashboard in `src/admin`.
- `backend/` Express and MongoDB. Serves the content API, the admin API, uploaded files and the finished pages.

All content is in the database. `backend/cms/schema.js` describes every editable field: the API checks data against it and the dashboard builds its forms from it, so a new field is added there and used in the component that shows it.

## Run it on your computer

Needs Node 20 or newer. MongoDB is not needed: a local one is downloaded and started for you.

```
cd frontend
npm install
npm run build
cd ../backend
npm install
npm run dev:local
```

Open http://localhost:3080 for the website and http://localhost:3080/admin for the dashboard. The first start imports the original website content and prints a temporary password for two test accounts. Delete `backend/.dev-db` and `backend/uploads` to start again.

While working on the frontend, also run `npm run dev` in `frontend/`. It sends API requests to port 3080.

Run the tests with `npm test` in `backend/`.

## Put it on the server

The Node app serves everything, and nginx passes the domain to it. Other websites on the same server are not touched, as long as only the `charithamunasinghe.lk` site file is changed.

1. Install MongoDB Community, listening on `127.0.0.1` only. With a database user, put its name and password in `mongodbURL`.
2. Copy the project to the server, then run `npm ci && npm run build` in `frontend/` and `npm ci --omit=dev` in `backend/`.
3. Create folders for uploads and backups **outside** the project, for example `/var/lib/biozone/uploads` and `/var/lib/biozone/backups`, owned by the user that runs the app.
4. Copy `backend/.env.example` to `backend/.env` and fill it in. Set `UPLOAD_DIR` and `BACKUP_DIR` to the folders from step 3. Pick another `PORT` if 3080 is in use.
5. In `backend/`, import the original content and create the accounts:

   ```
   npm run seed
   npm run create-admin -- super_admin "Full Name" developer@example.com
   npm run create-admin -- content_admin "Full Name" owner@example.com
   ```

   Each command prints a temporary password, which has to be replaced at the first sign-in. `seed` does nothing when there is content already.
6. Keep the app running with systemd or pm2: `node index.js` in `backend/`.
7. In the nginx site file of this domain, replace the `location` blocks:

   ```nginx
   client_max_body_size 101m;

   location / {
       proxy_pass http://127.0.0.1:3080;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
       proxy_read_timeout 300s;

       # The website stays up with its built-in content if the app is down.
       error_page 502 504 = @static;
   }

   location /uploads/ {
       alias /var/lib/biozone/uploads/;
       add_header X-Content-Type-Options nosniff always;
       expires 1y;
       location ~ /\. { deny all; }
   }

   location @static {
       root /path/to/project/frontend/dist;
       try_files $uri /index.html =502;
   }
   ```

   Run `nginx -t` before `systemctl reload nginx`. HTTPS is required: the sign-in cookie is only sent over HTTPS.
8. Sign in, open System and backups, and send a test email.

To update later: back up, get the new code, repeat step 2 and restart the app. Content changes never need a deployment.

## Accounts

- **Super Admin**: everything, including administrators, permissions, system settings, backups and the activity log.
- **Content Admin**: pages, timetable, posts, media, navigation, SEO and publishing. Website settings can be switched on for an account under Administrators.

The server checks permissions on every request. Accounts lock for 15 minutes after five wrong passwords. If the only Super Admin loses their password, create another one with `create-admin` on the server.

## Backups

`npm run backup` saves all content to `BACKUP_DIR` and keeps the newest 30. Run it every night, and copy the backup and upload folders to another computer or storage:

```
15 2 * * * cd /path/to/project/backend && /usr/bin/npm run backup --silent
```

`npm run restore -- /path/to/backup.json` brings the content back and first saves the current content. Stop the app before restoring and start it afterwards. Uploaded files, accounts and the activity log are not in these files, so also run `mongodump` regularly for a full copy of the database.

`npm run export-fallback` rewrites `frontend/src/content/fallback.json`, the content visitors see when the app cannot be reached.
