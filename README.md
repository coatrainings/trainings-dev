# trainings-dev

The DEV web pages, for testing only. All data here is test data.

| Folder | Page |
|---|---|
| `/` | Main page |
| `my/` | My Trainings |
| `myrecords/` | My Training Records |
| `qr/` | A participant's QR code |
| `register/` | Training Registration Form |
| `scanner/` | Attendance scanner |

- `config.js` holds the DEV web app link. Never put a production link in it.
- The pages come from the engine's repository (`web/site/`). Change them there, then run `node web/publish-dev.js`.
- `scanner/` is tested here first. After the owner's approval, it goes to the repository `attendance-scanner` with a pull request. Its `(DEV)` name stays here.
- `main` is what is published.
