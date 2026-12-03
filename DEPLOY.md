# Putting TaxSync AI online (free)

## Separate Vercel frontend and Flask backend

Set the Vercel **Production** environment variable `VITE_API_URL` to the backend origin only, for example
`https://<current-cloudflare-tunnel-host>` (do not append `/api` or a trailing slash), then redeploy. Vite
embeds this value in the public frontend build; do not use a server-only variable name for it.

On the backend, set `CORS_ORIGINS` to the exact Vercel origin (no trailing slash), such as
`https://tax-sync-ai-automated-multi-source.vercel.app`. For cookie-based login across these different sites,
set `COOKIE_SECURE=1` and `COOKIE_SAMESITE=None`, then restart the backend. The API client continues to send
`X-Requested-With`; do not allow wildcard CORS origins when credentials are enabled. Quick Tunnel hostnames
can change, so update `VITE_API_URL` and redeploy whenever the active tunnel hostname changes.

The three models need several GB of memory, so free hosts with 512 MB (Render free, many others) cannot run
them. A **Hugging Face Docker Space** on free *CPU Basic* hardware has 2 vCPU and 16 GB RAM, which is enough.
Data that must survive restarts goes to a free **Neon** PostgreSQL database, and email goes through **Brevo**,
because cloud hosts such as Hugging Face Spaces usually block outgoing SMTP (Gmail port 465/587).

| Piece | Free service | What it holds |
|---|---|---|
| App + models | Hugging Face Space (Docker, CPU Basic) | the code, the three models; disk is wiped on every restart |
| Database | Neon PostgreSQL (Free plan: 1 GB per project, sleeps after 5 min idle) | accounts, cases (deleted after 24 h), corrections |
| Email | Brevo (free plan) | reset / verification / reminder emails over HTTPS |

> **Use test documents only online.** Anyone who finds a public Space can open it. Never upload a real Form 16.
> Use **new** keys for the online copy - never your laptop's `ENCRYPTION_KEY`, and never upload `backend\.env`.

## 1. Database (Neon)
1. Sign up at neon.com, create a project (region: Singapore or Mumbai if offered).
2. Copy the connection string. It looks like `postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require`.
3. Change the start to `postgresql+psycopg2://` - that is your `DATABASE_URL`.

## 2. Email (Brevo)
1. Sign up at brevo.com. Under **Senders, Domains & Dedicated IPs → Senders**, add the address emails come from
   (for example your Gmail) and confirm it from the email Brevo sends.
2. Under **SMTP & API → API keys**, create a key - that is your `BREVO_API_KEY`.
3. Test from the laptop first: put `BREVO_API_KEY=...` and `SMTP_FROM=TaxSync AI <you@gmail.com>` in `backend\.env`,
   then `python scripts/check_email.py you@gmail.com`. (Remove the line again if you want the laptop to keep using Gmail SMTP.)

## 3. New keys
```powershell
cd C:\TaxSync-AI\backend
.\.venv\Scripts\Activate.ps1
python scripts/gen_keys.py
```
Keep the two lines it prints (`SECRET_KEY`, `ENCRYPTION_KEY`) in a safe place - losing `ENCRYPTION_KEY` makes the
online data unreadable.

## 4. Create the Space
1. huggingface.co → **New Space** → name `taxsync-ai`, SDK **Docker**, template **Blank**, hardware **CPU Basic (free)**.
   Choose **Public** for a demo others can open (test data only), or **Private** (then only you, logged in to Hugging Face, can open it).
2. Space → **Settings → Variables and secrets** → add these as **Secrets**:

| Name | Value |
|---|---|
| `SECRET_KEY` | from step 3 |
| `ENCRYPTION_KEY` | from step 3 |
| `DATABASE_URL` | from step 1 (`postgresql+psycopg2://...`) |
| `BREVO_API_KEY` | from step 2 |
| `SMTP_FROM` | `TaxSync AI <the-sender-you-verified@gmail.com>` |
| `APP_URL` | `https://<your-hf-name>-taxsync-ai.hf.space` |
| `ADMIN_EMAILS` | your email - that account becomes admin when it logs in |
| `GRIEVANCE_CONTACT` | (optional) privacy contact shown in the notice |

## 5. Upload code and models
```powershell
cd C:\TaxSync-AI
powershell -ExecutionPolicy Bypass -File deploy\huggingface\prepare_space.ps1
pip install -U huggingface_hub
hf auth login                       # paste a token with "write" access (huggingface.co → Settings → Access Tokens)
hf upload <your-hf-name>/taxsync-ai C:\TaxSync-Space . --repo-type space
```
`prepare_space.ps1` copies the code and `backend\models` to `C:\TaxSync-Space` and stops if it finds a `.env`,
database or backup file. The upload is large (the models), so it takes a while.

## 6. First start
- The Space builds the image (10-20 minutes the first time), then loads the models (about a minute).
- Open **`https://<your-hf-name>-taxsync-ai.hf.space`** directly. Inside the huggingface.co page the app is blocked
  on purpose (it refuses to be shown inside another site), and logins need the direct address.
- Check `https://<your-hf-name>-taxsync-ai.hf.space/api/health` → `"database_engine":"postgresql"`, `"email":"brevo"`, `"models":"ready"`.
- Register with the email in `ADMIN_EMAILS`, confirm it from the email, log in → **Admin → Model health / Users** appear.

## Good to know
- **Sleeps when unused** (free hardware): the first visit after a pause waits for the Space and the models to start.
- **Disk is not kept**: uploaded files vanish on restart (they are deleted after 24 h anyway); everything in the
  database stays in Neon.
- **Updating**: run `prepare_space.ps1` and `hf upload ...` again; the Space rebuilds by itself.
- **Emails may land in Spam** while the sender is a Gmail address sent through Brevo. A sender on your own
  domain (verified in Brevo with its DNS records) fixes that.
- Locally nothing changes: the laptop keeps using `backend\.env` (Gmail SMTP, local PostgreSQL).
