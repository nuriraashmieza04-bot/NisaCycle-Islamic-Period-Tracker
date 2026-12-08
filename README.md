# NisaCycle 

## Local installation (XAMPP)

1. Extract the `nisacycle_complete` folder into `C:\\xampp\\htdocs\\`.
2. In XAMPP Control Panel, start **Apache** and **MySQL**.
3. Open `http://localhost/phpmyadmin/`.
4. Import `nisacycle_complete/database/nisacycle.sql`. This creates `nisacycle_db` and its tables.
5. If you already had an older `nisacycle_db`, run `database/migrate_pin_column.sql` once in phpMyAdmin to add the PIN hash column. If you imported the updated schema into a new database, do not run the migration.
6. Check `backend/config/database.php`. The defaults are for standard XAMPP: host `localhost`, database `nisacycle_db`, username `root`, blank password.
7. Open **http://localhost/nisacycle_complete/**.

## Connected backend functions

- Account registration, login, logout, and PHP session restoration.
- User-owned period records and daily logs.
- Cycle length, period length, current tracking mode, and reminder settings.
- Qada' fasting counter, stored in `qada_records`.
- PIN set, verification, and disable actions. Only a password hash is stored in `user_settings.pin_hash`; the raw PIN is not stored in MySQL or localStorage.
- Browser localStorage is used as a local UI cache; authenticated data is synchronized with MySQL through `backend/api/state.php`.

## Database mapping

| App data | MySQL table |
|---|---|
| Account | `users`, `user_profiles` |
| Cycle settings | `cycle_settings` |
| Period dates | `period_records` |
| Daily symptom logs | `daily_logs` |
| Qada' fasting count | `qada_records` |
| PIN hash and reminder settings | `user_settings` |

## Troubleshooting

- If login does not work, confirm Apache and MySQL are running and verify database credentials in `backend/config/database.php`.
- If an API endpoint displays HTML or a PHP warning instead of JSON, check the Apache/PHP error log.
- After changing PHP or JS files, hard-refresh the browser with `Ctrl + F5`.
- To verify database writes, use phpMyAdmin and inspect the tables listed above.
- Keep the app under `htdocs` and open it through `http://localhost/...`; do not open `index.html` directly from File Explorer.

## Important notes

This is a local project build and still needs end-to-end testing in the target XAMPP/PHP/MySQL environment. The quiz result, prayer notes, profile email editing, feedback form, and appearance/font preference are currently frontend features and are not included in the MySQL synchronization endpoint. Cycle and health information is sensitive; do not deploy publicly until HTTPS, access controls, rate limiting, CSRF protection, privacy notice, backup and data deletion workflows have been reviewed. Never publish real database credentials to GitHub.


## Latest update: qada prayer notes and profile pictures
For an existing database, select `nisacycle_db` in phpMyAdmin and run `database/migrate_profile_and_prayer.sql` once. The update adds a profile-picture path column. Uploads are limited to JPG, PNG, or WEBP up to 3 MB and are stored under `uploads/avatars/`. Qada prayer entries are personal notes stored in `qada_records` as JSON; they are not a religious ruling or automatic calculation of prayer obligations.


## Team Project
- NUR SYASYA AINA BINTI ROSMAN (105743)
- FARAH ALEEZA NUR SYAHIEDA BINTI HOSSEIN (104121)
- NUR IRA ASHMIEZA BT ZULKIPLI (105644)
- FELYNCIA SENAI SURANG (104180)
- MUHAMAD ALIF MUHAIMIN BIN MUHAMAD TARMIZI (105122)

