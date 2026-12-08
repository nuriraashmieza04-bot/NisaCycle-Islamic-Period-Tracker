# NisaCycle V2 + PHP/MySQL (Fasa 1)

This package preserves the V2 frontend files. The PHP backend scaffold and SQL schema are added separately. **The existing frontend authentication is not connected to these endpoints yet**; that is the next integration phase after the database connection is tested.

## 1. Install locally with XAMPP
1. Install and open XAMPP.
2. Start **Apache** and **MySQL**.
3. Extract this ZIP. Copy the contents of its `nisacycle_complete` folder (including `index.html`, `css`, `js`, `assets`, `backend` and `database`) into `C:\xampp\htdocs\nisacycle\`.
5. Open `http://localhost/phpmyadmin`.
5. Choose **Import**, select `C:\xampp\htdocs\nisacycle\database\nisacycle.sql`, and run it. This creates `nisacycle_db` and the initial tables.
6. Open `C:\xampp\htdocs\nisacycle\backend\config\database.php`. The defaults are for a standard local XAMPP setup: host `localhost`, database `nisacycle_db`, user `root`, blank password. Change them if your MySQL root account has a password.
7. Test `http://localhost/nisacycle/backend/api/auth/me.php`. A JSON response with HTTP 401 is expected because you are not logged in yet. It confirms PHP is running; it does not yet prove the database connection until authenticated endpoints are exercised.

## 2. Important next test
Use an API client (for example, Thunder Client in VS Code or Postman) to send a POST request to:
`http://localhost/nisacycle/backend/api/auth/register.php`
with JSON body:
```json
{"name":"Demo User","email":"demo@example.com","password":"DemoPass123!","language":"en"}
```
Expected result: HTTP 201 and a user object. Then test `login.php`, `me.php`, and `logout.php`. For cookie-based sessions, keep the same client cookie jar between requests.

## 3. Security notes
- Do not expose `backend/config/database.php` or commit real credentials to GitHub.
- Use HTTPS in production. Configure InfinityFree database hostname, database name, username and password from its control panel; they are not necessarily `localhost` or the XAMPP defaults.
- The API uses PDO prepared statements, `password_hash`, `password_verify`, regenerated PHP session IDs, HttpOnly session cookies and generic login errors.
- Add rate limiting, email verification, password reset, CSRF protections appropriate to the final deployment, privacy notice, data export/deletion and tested backups before real users use the app.
- Health/cycle data is sensitive. Apply per-user ownership checks to every future API endpoint and never rely on a user ID supplied by the browser.
- The current V2 frontend still uses localStorage. Do not treat the app as a production service until the frontend has been connected to the API and tested end-to-end.

## 4. Planned phases
- Phase 1 (this package): XAMPP setup, MySQL schema, PHP database connection and authentication API scaffold.
- Phase 2: connect Create Account, Login, Logout and session restore in the existing V2 JavaScript without changing its visual design.
- Phase 3: profile, cycle settings and period records.
- Phase 4: daily logs, qada records and quiz results.
- Phase 5: PIN lock, security/privacy review, production deployment and Android packaging if required.
