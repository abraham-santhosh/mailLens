# MailLens

MailLens is a Gmail workspace built around **Hex**, an AI assistant that investigates email threads, prepares drafts for approval, and tracks pending replies and deadlines in a **Waiting for** view.

Ask **“Where’s my headphones refund?”** and Hex searches Gmail, points to the messages that support its findings, and prepares a follow-up. After you approve and send it, Hex can surface new replies in the tracked case.

## Screenshots

![MailLens Google sign-in screen](docs/screenshots/sign-in.png)

![Ask Hex above the MailLens inbox with category filters and Waiting for navigation](docs/screenshots/inbox.png)

The three feature screenshots below use sample mail.

#### Waiting for a reply

![Waiting for shows a tracked refund and the merchant’s new reply](docs/screenshots/waiting-for.png)

#### Email summary

![The email viewer shows a summary and a Friday action item](docs/screenshots/email-summary.png)

#### Review before moving to Trash

![Hex shows the selected messages and asks for approval before moving them to Trash](docs/screenshots/trash-approval.png)

## What you can do

- **Ask Hex** to investigate a request, continue the conversation, or draft and revise an email in plain language.
- **Review before sending.** Hex shows the recipient, subject, and body for approval. Bulk archive, read or unread, star, and Trash actions also require selection and approval.
- **Track replies** in **Waiting for**. Check on demand or connect background Gmail access to keep checking while MailLens is running and the browser tab is closed.
- **Browse and search Gmail** directly. Quick actions inside an email summarize it or draft a reply. Direct Gmail search works without a model.
- **Run AI locally** through Ollama, or configure cloud providers with quota limits and automatic fallback.

## How to access MailLens

Run the app locally using the steps below, then open **[http://localhost:5173](http://localhost:5173/)** and click **Sign in with Google**. This address is available on the computer running MailLens. A public URL requires a hosted deployment.

### Requirements

- [Node.js](https://nodejs.org/) 22.12+ or 24 LTS and npm
- A running [PostgreSQL](https://www.postgresql.org/) instance with an empty UTF-8 database
- A Google Cloud project with the Gmail API enabled and a **Web application** OAuth client
- [Ollama](https://ollama.com/) for local AI, or an API key for a supported cloud model provider

### 1. Clone the repo

```sh
git clone https://github.com/abraham-santhosh/mailLens.git
cd mailLens
```

### 2. Configure Google OAuth

In your Google Cloud project, enable the Gmail API and configure the OAuth consent screen. For an app in **Testing** mode, add the Gmail account you’ll use as a test user.

On the **Web application** OAuth client, add `http://localhost:5173` to both **Authorized JavaScript origins** and **Authorized redirect URIs**. Use that exact address and port to open the app. Save the client ID and secret locally. [Google OAuth setup](https://developers.google.com/identity/oauth2/web/guides/get-google-api-clientid)

### 3. Set up the environment

Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL` to your PostgreSQL connection string. Set `CLIENT_ID` and `CLIENT_SECRET` from Google Cloud. Keep `REDIRECT_URI=http://localhost:5173` and `PORT=5000` for local development.

Create `frontend/.env` with the same client ID used in the backend:

```dotenv
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

Keep both environment files local and out of Git.

**For local AI**, start Ollama, pull an installed model, and set its model name in `backend/.env`. For example:

```sh
ollama pull qwen3.5:9b
```

```dotenv
OLLAMA_MODEL=qwen3.5:9b
OLLAMA_URL=http://localhost:11434
```

Leave cloud keys blank to keep AI inference on your computer. The app still connects to Google for Gmail. On CPU, the first request may take longer as the model loads.

**For cloud AI**, configure one or more keys from [`backend/.env.example`](backend/.env.example). The supported providers are Gemini, Groq, Cerebras, and OpenRouter. In production, configured cloud providers also need their `*_FREE_BUDGET` limits.

### 4. Start the backend and frontend

From the repository root, run these in **two terminals**.

**Terminal 1 — Backend**

```sh
cd backend
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

**Terminal 2 — Frontend**

```sh
cd frontend
npm ci
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173/)**. The backend listens on port 5000 and Vite forwards its API requests. If Vite chooses another port, free port 5173 and restart it so the browser origin matches your OAuth configuration.

## Try Hex

1. Sign in and ask **“Find emails from Udacity”** or **“Where’s my headphones refund?”**
2. Open a cited email to verify what Hex found, or review the reply it prepared.
3. Click **Track in Waiting for** to follow the issue. If you choose to send a draft, confirm the address and wording, grant Gmail sending permission when prompted, and click **Approve and send**.
4. To keep checking after closing the tab, open **Waiting for → Connect background Gmail access**. Approve the connection with the same Google account and keep the backend or worker running.

If background authorization fails, check that the OAuth client secret belongs to the same client ID, then restart the backend after updating it. **Check for replies** can still use your current Gmail session while you’re signed in.

## Stack and deployment

**React and Vite** power the notebook-style interface. **Node.js and Express** handle Gmail requests and the Hex workflow. **PostgreSQL and Prisma** store mail metadata, conversations, tracked cases, and provider budgets.

The root [Dockerfile](Dockerfile) builds the frontend and serves it with the API from one origin. [Docker Compose](compose.yaml) runs a migration job, web service, and separate worker against an existing PostgreSQL database.

- Set `VITE_GOOGLE_CLIENT_ID` and `DEPLOY_DATABASE_URL` in the deployment environment. Put backend settings in `backend/.env` or set `MAILLENS_ENV_FILE`.
- Set `REDIRECT_URI` to the deployed HTTPS browser origin, without a trailing slash, and register that origin in Google Cloud. The sample Compose service binds to localhost port 5000 for a reverse proxy.
- Run `docker compose up --build -d`. Use `/healthz` for liveness and `/readyz` for database readiness.
- Gmail read access is a restricted OAuth scope. Complete Google’s applicable verification and security assessment before public enrollment. Review provider data terms before enabling `MAIL_AI_APPROVED=true` in production. Local Ollama in a containerized deployment needs a reachable private Ollama endpoint. [Gmail OAuth scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)

Cloud quotas vary by provider and account. MailLens applies shared request and token budgets and can switch providers. If available AI capacity runs out, direct Gmail search and browsing remain available.
