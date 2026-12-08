# MailLens

MailLens is a Gmail workspace built around **Hex**, an AI assistant that investigates email threads, prepares drafts for approval, and tracks pending replies and deadlines in a dedicated **Waiting for** view.

Ask **“Where’s my headphones refund?”** and Hex searches related Gmail threads, links to the messages that support its findings, and prepares a follow-up. When you send it, Hex can check the thread for replies and show what is still pending.

## Features

- **Ask Hex** in plain language, continue the conversation, and review linked email sources.
- **Compose and follow up** with editable instructions and explicit approval of the recipient, subject, and message before sending.
- **Track open cases** with reply updates, follow-up dates, and an option to connect background Gmail access.
- **Manage Gmail** with inbox search, quick summaries and reply drafts, and approval for bulk mailbox changes.
- **Run AI locally** with Ollama or configure cloud providers with fallbacks and shared quotas. Direct Gmail search stays available without an AI provider.


## Tech Stack

### Backend
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Google OAuth 2.0
- **Email API**: Gmail API (googleapis)
- **AI Engine**: Gemini, Groq, Cerebras, and OpenRouter free-model routing

### Frontend
- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **State Management**: React Context API
- **HTTP Client**: Native Fetch API

## Project Structure

```
mailLens/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── gmail.js              # Gmail API configuration
│   │   ├── controllers/
│   │   │   ├── gmailController.js    # Email endpoints
│   │   │   ├── aiController.js       # AI endpoints
│   │   │   └── analyticsController.js # Analytics endpoints
│   │   ├── middleware/
│   │   │   └── auth.js               # Authentication middleware
│   │   ├── routes/
│   │   │   ├── gmailRoutes.js        # Email routes
│   │   │   ├── aiRoutes.js           # AI routes
│   │   │   └── analyticsRoutes.js    # Analytics routes
│   │   ├── services/
│   │   │   ├── gmailService.js       # Gmail API service
│   │   │   ├── syncService.js        # Database sync service
│   │   │   ├── aiService.js          # AI processing engine
│   │   │   └── analyticsService.js   # Analytics calculations
│   │   ├── prisma/
│   │   │   └── prisma.js             # Prisma client
│   │   ├── app.js                    # Express app setup
│   │   └── server.js                 # Server entry point
│   ├── prisma/
│   │   └── schema.prisma             # Database schema
│   ├── .env                          # Environment variables
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   │   └── Auth.jsx          # Google OAuth login
│   │   │   ├── Sidebar/
│   │   │   │   └── Sidebar.jsx       # Navigation sidebar
│   │   │   ├── Topbar/
│   │   │   │   └── Topbar.jsx        # Top navigation bar
│   │   │   ├── CategoryTabs/
│   │   │   │   └── CategoryTabs.jsx  # Gmail category tabs
│   │   │   ├── Inbox/
│   │   │   │   └── Inbox.jsx         # Email list with pagination
│   │   │   ├── EmailCard/
│   │   │   │   └── EmailCard.jsx     # Individual email card
│   │   │   ├── EmailViewer/
│   │   │   │   └── EmailViewer.jsx   # Full email view
│   │   │   ├── AIAssistant/
│   │   │   │   └── AIAssistant.jsx   # AI suggestions panel
│   │   │   ├── Analytics/
│   │   │   │   └── Analytics.jsx     # Analytics dashboard
│   │   ├── hooks/
│   │   │   ├── useEmails.js          # Email fetching hook
│   │   │   └── useDebounce.js        # Debounce hook
│   │   ├── context/
│   │   │   └── MailContext.jsx       # Global state management
│   │   ├── services/
│   │   │   ├── api.js                # Backend API calls
│   │   │   ├── gmail.js              # Gmail API utilities
│   │   │   └── gmailActions.js       # Gmail actions
│   │   ├── App.jsx                   # Main app component
│   │   ├── main.jsx                  # Entry point
│   │   └── index.css                 # Global styles
│   ├── .env                          # Environment variables
│   ├── vite.config.js                # Vite configuration
│   └── package.json
│
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 22.12+ or Node.js 24 LTS
- PostgreSQL (v12 or higher)
- Google Cloud Console Account
- Git

### Step 1: Clone the Repository

```bash
git clone <your-repo-url>
cd mailLens
```

### Step 2: Database Setup

1. **Install PostgreSQL** (if not already installed)
   - Windows: Download from https://www.postgresql.org/download/windows/
   - Mac: `brew install postgresql`
   - Linux: `sudo apt-get install postgresql`

2. **Create Database**
   ```bash
   # Login to PostgreSQL
   psql -U postgres

   # Create database
   CREATE DATABASE MailLensDB;

   # Exit
   \q
   ```

### Step 3: Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Edit `backend/.env`:
   ```env
   # Database
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/MailLensDB"

   # Google OAuth (Get from Google Cloud Console)
   CLIENT_ID=your-client-id.apps.googleusercontent.com
   CLIENT_SECRET=your-client-secret
   REDIRECT_URI=http://localhost:5173

   # Server
   PORT=5000
   NODE_ENV=development
   ```

4. **Set up Google OAuth**

   - Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   - Create a new project or select existing
   - Enable Gmail API:
     - Go to "APIs & Services" > "Library"
     - Search for "Gmail API" and enable it
   - Create OAuth 2.0 Credentials:
     - Go to "APIs & Services" > "Credentials"
     - Click "Create Credentials" > "OAuth client ID"
     - Application type: "Web application"
     - Authorized JavaScript origins and Authorized redirect URIs: `http://localhost:5173`
     - Copy the Client ID and Client Secret to your `.env` file

5. **Configure AI providers**

   For on-device AI, run Ollama and set `OLLAMA_MODEL` to an installed model such as `qwen3.5:9b`. Leave cloud keys blank to keep inference on this computer. Ollama runs first when configured. The first request can take longer while the model loads.

   For cloud AI, see `backend/.env.example` for provider keys and model IDs. Set at least one key from a free-tier account or project. Configure two or more providers for automatic fallback. Leave billing disabled for cloud projects where you want a hard zero-cost limit. OpenRouter is pinned to its free router. Provider quotas and data-use terms vary.


6. **Initialize database**
   ```bash
   # Generate Prisma client
   npx prisma generate

   # Run migrations
   npx prisma migrate deploy

   # (Optional) Open Prisma Studio to view database
   npx prisma studio
   ```

7. **Start backend server**
   ```bash
   npm run dev
   ```

   Server will run on `http://localhost:5000`

### Step 4: Frontend Setup

1. **Open new terminal and navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Edit `frontend/.env`:
   ```env
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```

4. **Start frontend development server**
   ```bash
   npm run dev
   ```

   Frontend will run on `http://localhost:5173`

### Step 5: Access the Application

1. Open browser and go to `http://localhost:5173`
2. Click "Sign in with Google"
3. Grant permissions to access Gmail
4. Start exploring your AI-powered inbox!

## API Endpoints

### Emails
- `GET /api/emails` - Fetch emails with filters
- `GET /api/emails/:id` - Fetch single email

### AI

- `POST /api/ai/insights/:emailId` analyzes one email or its conversation
- `POST /api/ai/reply/:emailId` returns an editable reply draft
- `POST /api/ai/search` translates natural language into a Gmail query
- `POST /api/ai/chat` answers from retrieved messages
- `GET /api/ai/workspace` returns cached inbox analysis, preferences, and the latest briefing
- `PUT /api/ai/preferences` updates background analysis and the briefing schedule
- `POST /api/ai/briefing-gmail` and `DELETE /api/ai/briefing-gmail` connect or disconnect offline inbox access


### Analytics
- `GET /api/analytics` - Get comprehensive analytics

## Database Schema

### User
- `id` - Primary key
- `googleId` - Google user ID
- `email` - User email
- `name` - User name
- `picture` - Profile picture URL
- `refreshToken` - Google refresh token
- `createdAt` - Account creation date

### Email
- `id` - Primary key
- `gmailId` - Gmail message ID
- `threadId` - Gmail thread ID
- `userId` - Foreign key to User
- `sender` - Sender name
- `recipient` - Recipient
- `subject` - Email subject
- `snippet` - Email preview
- `body` - Full email body
- `labels` - Gmail labels
- `unread` - Unread status
- `starred` - Starred status
- `category` - AI-categorized category
- `priority` - AI priority score (0-100)
- `aiSummary` - AI-generated summary
- `hasActionItem` - Action item detected
- `hasDeadline` - Deadline detected
- `hasMeeting` - Meeting detected
- `receivedAt` - Email timestamp
- `syncedAt` - Sync timestamp

## Using MailLens AI

Open an email and use **Analyze** for a summary, priority, sentiment, and action items. Select **Conversation** to include the latest messages in the thread. The reply generator produces a draft you can edit and copy into Gmail.

Open **Ask MailLens AI** to search with ordinary language or ask questions grounded in recent matching Gmail threads. Results link to the original messages. The same panel shows cached action items and priority from recent inbox previews when background analysis is enabled.

For a daily briefing, enable it in the AI panel, choose your local time and IANA timezone, and save. The running worker checks due schedules in batches and the result appears in the dashboard. **Connect offline Gmail** lets the backend read fresh inbox previews while the web app is closed. Without that connection, it uses previously synced previews. The backend encrypts the offline token using the OAuth client secret. Reconnect offline Gmail after rotating that secret.

Email retrieval is independent of AI. Message and draft results are cached per account. Background analysis and briefings are opt-in. AI actions send the necessary question or email text to the configured providers. Provider fallback is Gemini, Groq, Cerebras, then OpenRouter, skipping missing keys and temporary cooldowns. If every provider is unavailable, existing email browsing and ordinary Gmail search still work.


## Development

### Running in Development

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### Database Migrations

```bash
cd backend

# Create new migration
npx prisma migrate dev --name your_migration_name

# Apply migrations
npx prisma migrate deploy

# Reset database (caution: deletes all data)
npx prisma migrate reset
```

### Building for Production

**Backend:**
```bash
cd backend
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
```

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Verify DATABASE_URL in `.env` is correct
- Check if database exists: `psql -U postgres -l`

### Google OAuth Issues
- Verify CLIENT_ID and CLIENT_SECRET are correct
- Ensure redirect URI matches in Google Cloud Console
- Check that Gmail API is enabled
- Clear browser cache and try again

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

## Future Enhancements

- [ ] OpenAI/Claude integration for advanced AI
- [ ] Multi-account support
- [ ] Team collaboration features
- [ ] Admin dashboard
- [ ] Stripe subscriptions
- [ ] Background workers for sync
- [ ] Cron-based email syncing
- [ ] PWA support
- [ ] Mobile app
- [ ] Dark/Light mode toggle
- [ ] Keyboard shortcuts
- [ ] Desktop notifications

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
## Deploying MailLens

The root Dockerfile builds the React frontend and serves it from the same origin as the Express API. The Compose example runs a migration job, a web service, and a separate briefing worker. Set `VITE_GOOGLE_CLIENT_ID` and `DEPLOY_DATABASE_URL` in your deployment environment, then run `docker compose up --build -d`. The web service binds to loopback in Compose for use behind your HTTPS reverse proxy. Managed hosts can run the same image as separate web and worker services. Route traffic to ready web replicas using `/readyz`, and run `prisma migrate deploy` before routing traffic to a new release. Use `/healthz` for process liveness.

Register your HTTPS origin in Google OAuth and use that exact origin for `REDIRECT_URI` (no trailing slash). Gmail read access is a restricted OAuth scope. Complete Google verification and the required security assessment for server-side processing before public enrollment. Review each configured provider's data-use terms for Gmail content. Enable `MAIL_AI_APPROVED=true` in production only when your deployment's use of Gmail data and the selected providers is approved. Use separate deployment credentials and a UTF-8, TLS-enabled PostgreSQL instance. An Ollama server for hosted deployments needs its own compute and a private network connection to the application.

For each enabled production provider, set its key and corresponding `*_FREE_BUDGET` to four comma-separated positive integers. These are requests per minute, reserved tokens per minute, requests per UTC day, and reserved tokens per UTC day. Use accounts with billing disabled and caps below their actual quotas. Budgets and cooldowns are shared across instances through PostgreSQL. Reservation counts conservatively include input, output, and request overhead. The orchestrator skips unavailable capacity and can fall back to another configured provider. OpenRouter uses its free-only router. If the free pool is exhausted, uncached AI requests will be rejected and ordinary Gmail browsing still works.

For high traffic, use an HTTPS load balancer with edge rate limiting, multiple web replicas, and a PostgreSQL connection pool sized for the deployment. Briefing workers can scale independently and claim scheduled accounts in bounded batches. Monitor database connections and latency, worker lag, Gmail quotas, and AI rejections. Measure sign-in, inbox, AI, and worker throughput with representative data before setting a public capacity target. A free model pool has finite throughput and cannot guarantee AI access for 100,000 users.

- [Gmail OAuth scopes and verification](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [Google Workspace user data policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)
- [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)

## Using Hex

Open **Ask Hex** and describe a goal. Hex searches Gmail, reviews related threads, and prepares findings with links to the original messages. It can suggest a checklist, follow-up date, and email draft. Open an individual email for quick summaries and reply drafting.

Approve the recipient, subject, and body in MailLens to send a Hex draft. Gmail asks for sending permission separately the first time. Successful sends go to **Waiting for**. You can also track an issue without sending a message. Hex never sends automatically. If Gmail does not confirm a send, Hex checks for the message in the thread and avoids a second send.

Use **Waiting for** to see replies, due dates, and resolved items. Connect background Gmail access from that screen to let the running worker check the linked Gmail threads when the browser is closed. With an active sign-in you can also check a case on demand. Follow-up reminders and updates appear in the app. Tracking stops when you mark the case resolved.
