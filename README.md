# Community AI Forum

A modern forum application built with React, TypeScript, and Supabase featuring AI-powered content generation and community discussions.

## Features

- 🔐 User authentication (sign up/sign in)
- 📝 Create and edit posts with AI assistance
- 💬 Comment system with voting
- 🏆 Community leaderboard with reputation system
- 🤖 AI-powered post generation and discussion summaries
- 📱 Responsive design with mobile support
- ⚡ Real-time updates with Supabase

## Setup Instructions

### 1. Supabase Setup

1. Go to [Supabase](https://supabase.com) and create a new project
2. Once your project is created, go to Settings > API
3. Copy your project URL and anon key

### 2. Environment Configuration

1. Create a `.env` file in the root directory
2. Add your Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
```

### 3. Cloudinary Setup (Required for Image Uploads)

1. Go to [Cloudinary](https://cloudinary.com) and create a free account
2. In your Cloudinary Dashboard, note your **Cloud Name**
3. Go to Settings > Upload > Upload presets
4. Make sure you have an **unsigned upload preset** (or create one):
   - Click "Add upload preset"
   - Set **Signing Mode** to "Unsigned"
   - Set **Preset name** to `ml_default` (or use existing)
   - Save the preset
5. Add your Cloud Name to the `.env` file

### 3. Database Setup

The database schema will be automatically created when you connect to Supabase. The migrations in the `supabase/migrations` folder contain:

- User profiles with reputation system
- Posts and comments with voting
- Row Level Security (RLS) policies
- Automatic reputation scoring triggers

### 4. Authentication Configuration

In your Supabase dashboard:
1. Go to Authentication > Settings
2. Disable "Enable email confirmations" for easier testing
3. Configure any additional auth providers if needed

### 5. Run the Application

```bash
npm install
npm run dev
```

## Project Structure

```
src/
├── components/          # Reusable UI components
├── context/            # React context providers
├── hooks/              # Custom React hooks
├── lib/                # Utility libraries and Supabase client
├── views/              # Main application views
└── types/              # TypeScript type definitions

supabase/
└── migrations/         # Database schema migrations
```

## Key Features Explained

### Authentication System
- Email/password authentication with Supabase Auth
- User profiles with usernames and reputation scores
- Protected routes for authenticated users

### Voting & Reputation System
- Users can upvote/downvote posts and comments
- Automatic reputation calculation:
  - +10 points for post upvotes
  - +5 points for comment upvotes
  - +2 points for giving upvotes
  - -2 points for receiving downvotes

### AI Features
- AI-powered post generation with topic suggestions
- Discussion summaries using AI analysis
- Smart content recommendations

### Real-time Features
- Live vote count updates
- Real-time comment additions
- Instant reputation score changes

## Technologies Used

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Real-time)
- **Icons**: Lucide React
- **Build Tool**: Vite
- **Deployment**: Ready for Vercel, Netlify, or similar platforms

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use this project for learning or commercial purposes.