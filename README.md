# RefundOps AI

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

Enterprise AI-powered customer support platform for handling refunds and customer service calls with real-time voice intelligence.

## Features

- **Live Voice Agent**: Real-time voice conversations using Google Gemini 2.5 Flash Native Audio
- **AI Call Analysis**: Automatic sentiment analysis and intent recognition from call transcripts
- **Customer Database**: Manage customer records with order information and refund status
- **Dashboard & Analytics**: Real-time metrics, sentiment trends, and call intelligence
- **Daily Reports**: AI-generated intelligence reports with insights and recommendations
- **Company Policy Customization**: Train your AI agent with company-specific refund policies

## Prerequisites

- Node.js (v18 or higher)
- A Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))
- A Supabase account ([Sign up here](https://supabase.com))

## Setup Instructions

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd refundops-ai

# Install dependencies
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the root directory:

```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_SUPABASE_URL=your_supabase_url_here
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

**Getting your Gemini API Key:**
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key and paste it into `.env.local`

**Getting your Supabase credentials:**
1. Sign up at [Supabase](https://supabase.com)
2. Create a new project
3. Go to Settings > API
4. Copy the "Project URL" and "anon public" key

### 3. Database Setup

1. Open your Supabase project dashboard
2. Go to SQL Editor
3. Run the SQL script from `supabase/schema.sql`
4. This will create all necessary tables and security policies

### 4. Run the Application

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## First Time Setup

1. **Sign Up**: Use invitation code `NZT01` to create an account
2. **Upload Customer Database**: Upload a CSV file with customer data (or use mock data for demo)
3. **Assign Phone Number**: The system will provision a phone number for your AI agent
4. **Configure Call Forwarding**: Set up call forwarding from your business line
5. **Set Refund Policy**: Enter your company's refund policy to train the AI
6. **Test Call**: Make a test call to verify everything works

## CSV Format

When uploading customer data, use the following CSV format:

```csv
Name,Phone,Email,Order ID,Product,Refund Status
John Doe,555-1234,john@example.com,ORD-001,Widget,None
Jane Smith,555-5678,jane@example.com,ORD-002,Gadget,Pending
```

**Required columns:**
- Name (required, min 2 characters)
- Phone (optional)
- Email (optional, must be valid format if provided)
- Order ID (optional, auto-generated if missing)
- Product (optional)
- Refund Status (optional, defaults to "None")

## Project Structure

```
refundops-ai/
├── components/          # React components
│   ├── Dashboard.tsx   # Main dashboard with analytics
│   ├── LiveAgent.tsx   # Voice agent interface
│   ├── Customers.tsx   # Customer database management
│   ├── Settings.tsx    # Settings page
│   └── ...
├── services/           # Business logic and API services
│   ├── geminiService.ts    # Gemini AI integration
│   ├── supabaseService.ts  # Database operations
│   └── supabaseClient.ts   # Supabase client configuration
├── supabase/           # Database schema
│   └── schema.sql     # SQL schema file
└── types.ts           # TypeScript type definitions
```

## Troubleshooting

### API Key Issues

**Error: "Gemini API Key is missing"**
- Check that `.env.local` exists in the root directory
- Verify the key is named `VITE_GEMINI_API_KEY`
- Restart the dev server after adding the key

### Database Connection Issues

**Error: "Failed to load customers"**
- Verify Supabase credentials in `.env.local`
- Check that the database schema has been run
- Ensure Row Level Security policies are enabled

### Voice Agent Not Starting

**Error: "Failed to start voice session"**
- Check browser console for detailed errors
- Ensure microphone permissions are granted
- Verify Gemini API key is valid and has quota remaining

### CSV Upload Issues

**Error: "CSV validation failed"**
- Check that your CSV has the required columns
- Ensure email addresses are in valid format
- Verify names are at least 2 characters long

## Deployment

### Deploy to Netlify

The app is configured for easy deployment to Netlify.

#### Quick Deploy

1. **Push your code to GitHub/GitLab/Bitbucket**

2. **Connect to Netlify:**
   - Go to [netlify.com](https://netlify.com)
   - Click "Add new site" → "Import an existing project"
   - Connect your Git provider and select the repository
   - Netlify will auto-detect the build settings from `netlify.toml`

3. **Configure Environment Variables:**
   - Go to Site settings → Environment variables
   - Add the following:
     - `VITE_GEMINI_API_KEY` = Your Gemini API key
     - `VITE_SUPABASE_URL` = Your Supabase project URL
     - `VITE_SUPABASE_ANON_KEY` = Your Supabase anon key

4. **Update Supabase CORS:**
   - In Supabase Dashboard → Settings → API
   - Add your Netlify domain to "Additional Allowed Origins":
     - `https://your-site-name.netlify.app`
     - Or your custom domain (e.g., `https://nextrohub.com`)

5. **Deploy:**
   - Netlify will automatically deploy on every push to your main branch
   - Or manually trigger a deploy from the Deploys tab

#### Custom Domain Setup

1. In Netlify Dashboard → Domain settings
2. Add custom domain (e.g., `nextrohub.com`)
3. Follow DNS configuration instructions
4. Update Supabase CORS with your custom domain

#### Netlify CLI Deployment (Alternative)

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Initialize and deploy
netlify init
netlify deploy --prod
```

## Development

### Building for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Security Notes

- Never commit `.env.local` to version control
- Keep your API keys secure
- Use environment variables for all sensitive data
- Supabase Row Level Security ensures users can only access their own data

## Support

For issues or questions, please check the troubleshooting section above or open an issue in the repository.

## License

[Add your license here]
