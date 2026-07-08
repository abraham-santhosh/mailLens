# MailLens - AI-Powered Email Intelligence

MailLens is a full-stack SaaS application that transforms your Gmail inbox into an intelligent, AI-powered productivity tool. It automatically categorizes emails, detects priorities, extracts action items, and provides actionable insights.

## Features

### Core Features
- ✅ Google OAuth Authentication
- ✅ Gmail API Integration
- ✅ Real-time Email Sync
- ✅ Email Pagination & Search
- ✅ Labels & Categories
- ✅ Read/Unread, Star, Archive
- ✅ Thread View
- ✅ Attachment Support

### AI Features
- 🤖 AI Email Categorization (Personal, Promotions, Social, Updates, Forums)
- 🤖 AI-Powered Email Summaries
- 🤖 Priority Scoring (0-100)
- 🤖 Smart Reply Suggestions
- 🤖 Action Item Extraction
- 🤖 Deadline Detection
- 🤖 Meeting Detection
- 🤖 Natural Language Search
- 🤖 Daily Digest
- 🤖 Weekly Summary

### Analytics
- 📊 Inbox Health Score
- 📊 Category Breakdown Charts
- 📊 Top Contacts
- 📊 Email Trends (30 days)
- 📊 Productivity Metrics

### UI/UX
- 🎨 Modern Dark Theme
- 📱 Responsive Design
- ⚡ Real-time Updates
- 🎯 Category Tabs
- 📌 Smart Views
- 🏷️ Custom Labels

## Tech Stack

### Backend
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Google OAuth 2.0
- **Email API**: Gmail API (googleapis)
- **AI Engine**: Custom rule-based AI (extensible to OpenAI/Claude)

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
│   │   │   ├── DailySummary/
│   │   │   │   └── DailySummary.jsx  # Daily email summary
│   │   │   └── UpcomingReminders/
│   │   │       └── UpcomingReminders.jsx # Deadline reminders
│   │   ├── pages/
│   │   │   └── Dashboard.jsx         # Main dashboard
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

- Node.js (v18 or higher)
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
     - Authorized redirect URIs: `http://localhost:5173`
     - Copy the Client ID and Client Secret to your `.env` file

5. **Initialize database**
   ```bash
   # Generate Prisma client
   npx prisma generate
   
   # Run migrations
   npx prisma migrate dev --name init
   
   # (Optional) Open Prisma Studio to view database
   npx prisma studio
   ```

6. **Start backend server**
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
- `GET /api/ai/summary` - Get AI summary of recent emails
- `GET /api/ai/smart-replies/:emailId` - Get smart reply suggestions
- `GET /api/ai/daily-digest` - Get daily email digest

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

## AI Features Explained

### Email Categorization
Emails are automatically categorized into:
- **CATEGORY_PERSONAL**: Personal emails
- **CATEGORY_PROMOTIONS**: Sales, offers, discounts
- **CATEGORY_SOCIAL**: Social media notifications
- **CATEGORY_UPDATES**: Notifications, alerts
- **CATEGORY_FORUMS**: Forum discussions

### Priority Scoring
Priority is calculated based on:
- Keywords (urgent, important, asap, deadline, etc.)
- Unread status
- Starred status
- Meeting/action item detection

### Action Item Detection
Identifies emails requiring action using keywords:
- "please", "need", "required", "action", "review", "approve", "complete", "submit"

### Deadline Detection
Patterns detected:
- "by Monday/Tuesday/etc."
- "deadline: [date]"
- "due by [date]"
- "by [date]"

### Meeting Detection
Keywords:
- "meeting", "call", "conference", "zoom", "teams", "calendar", "invite"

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