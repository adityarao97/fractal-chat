<div align="center">

# 🌌 Fractal

### *The AI Chat Interface That Remembers You*

[![Next.js](https://img.shields.io/badge/Next.js-16.1.0-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Branch conversations. Explore infinitely. Chat with an AI that knows YOU.**

[🚀 Live Demo](#) • [📖 Documentation](#features) • [🎥 Video Demo](#)

</div>

---

## ✨ What is Fractal?

Fractal reimagines AI chat as a **multi-dimensional conversation space**. Unlike linear chat apps that trap you in a single thread, Fractal lets you:

- 🌿 **Branch** any conversation to explore multiple paths simultaneously
- 🧠 **Remember** you through deep Supermemory integration
- 🔍 **Search** the web in real-time with Exa
- 🤖 **Think** with Google's Gemini for general knowledge
- 🗺️ **Visualize** your thoughts as an interactive mind map
- 🎨 **Personalize** with AI-generated themes matching YOUR personality

> **Think of it as:** *"Choose Your Own Adventure" meets ChatGPT, with a personal memory that actually knows who you are.*

---

## 🎯 The Problem Fractal Solves

| Traditional Chat Apps | 🌌 Fractal |
|----------------------|-----------|
| ❌ Linear conversations - one path only | ✅ Infinite branching - explore all possibilities |
| ❌ Generic AI with no context about you | ✅ Personal AI powered by your Supermemory profile |
| ❌ No idea which AI is answering | ✅ Clear attribution: Gemini 🤖, Exa 🔍, or Memory 🧠 |
| ❌ Lost conversation threads | ✅ Visual graph showing all connections |
| ❌ One-size-fits-all UI | ✅ Dynamic theme generated from YOUR interests |

---

## 🚀 Features

### 🌳 **Branching Conversations**
Create new conversation branches at any point. Rewind time, explore alternative questions, and maintain parallel discussion threads—all visually connected.

### 🧠 **Three-Brain AI System**
Fractal intelligently routes your queries to the right AI:
- **Gemini** 🤖 - General knowledge & reasoning
- **Exa** 🔍 - Real-time web search with sources
- **Supermemory** 🧠 - Personal context about YOU

### 🗺️ **Solar System Graph**
Watch your conversations form a living constellation. Every message is a node, every branch is a new orbit. Drag, zoom, and explore your thought space.

### 🎨 **AI-Generated Personal Themes**
Fractal reads your Supermemory profile—your interests, personality, aesthetic preferences—and generates a unique color palette and theme just for you.

### 🎯 **Smart Query Routing**
Ask "Explain quantum physics" → **Gemini answers**  
Ask "Latest AI news in December 2024" → **Exa searches the web**  
Ask "How many years of work experience do I have?" → **Supermemory recalls YOUR data**

### ⚡ **Instant Graph Updates**
Create a branch? It shoots into the graph instantly. Delete a node? Optimistic UI removes it before the server even responds.

---

## 🛠️ Tech Stack

<div align="center">

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16 (App Router) + React + TypeScript |
| **Styling** | Tailwind CSS + Framer Motion |
| **AI/LLM** | Google Gemini (via Vercel AI SDK) |
| **Tools** | Exa Search API + Supermemory API |
| **Database** | PostgreSQL 17 + Drizzle ORM |
| **Auth** | NextAuth.js (Google + GitHub OAuth) |
| **Visualization** | react-force-graph-2d |
| **Deployment** | Vercel |

</div>

---

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 17
- Google OAuth credentials
- API keys for:
  - Google Gemini API
  - Exa API
  - Supermemory API

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/adityarao97/fractal-chat.git
cd fractal-chat
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Set Up PostgreSQL

Start a local PostgreSQL instance (via Docker):

```bash
docker-compose up -d
```

Or use your own PostgreSQL server.

### 4️⃣ Configure Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fractal"

# NextAuth
AUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# GitHub OAuth (optional)
GITHUB_ID="your-github-id"
GITHUB_SECRET="your-github-secret"

# AI APIs
GOOGLE_GENERATIVE_AI_API_KEY="your-gemini-api-key"
EXA_API_KEY="your-exa-api-key"
SUPERMEMORY_API_KEY="your-supermemory-api-key"
SUPERMEMORY_API_URL="https://api.supermemory.ai"
```

### 5️⃣ Run Database Migrations

```bash
npm run db:push
```

### 6️⃣ Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) 🚀

---

## 🎮 Usage

### Creating Your First Conversation

1. **Sign in** with Google or GitHub
2. **Complete onboarding** - Tell Fractal about yourself
3. **Start chatting** - Ask anything!
4. **Watch the agent icons** - See which AI is responding (🤖 Gemini, 🔍 Exa, 🧠 Supermemory)

### Branching a Conversation

1. Click any message node in the **graph view**
2. Type a new question in the input
3. Watch a new branch shoot off in the graph!

### Personal Memory Queries

```
"What's my job title?"
"How many years of experience do I have?"
"What are my interests?"
```

Fractal will query your Supermemory profile and answer with YOUR context.

### Web Search Queries

```
"Latest developments in AI for December 2024"
"Recent news about quantum computing"
"Sacramento weather forecast"
```

Fractal will search the web via Exa and cite sources.

### General Knowledge

```
"Explain quantum entanglement"
"What is the speed of light?"
"How does photosynthesis work?"
```

Fractal will use Gemini's knowledge base directly.

---

## 🧪 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:push` | Push schema changes to database |
| `npm run db:studio` | Open Drizzle Studio (database GUI) |
| `npm run db:clear-chats` | Clear all chat messages (keep user profile) |
| `npm run db:purge` | ⚠️ Purge entire database (destructive) |

---

## 🗺️ Project Structure

```
fractal-chat/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # NextAuth handlers
│   │   │   └── theme/         # Theme generation
│   │   ├── auth/              # Sign-in page
│   │   ├── onboarding/        # User onboarding flow
│   │   └── page.tsx           # Main chat interface
│   ├── components/            # React components
│   │   ├── ChatCanvas.tsx     # Main chat UI
│   │   ├── ChatInterface.tsx  # Message input/display
│   │   ├── GraphView.tsx      # Force graph visualization
│   │   └── ActionCard.tsx     # Tool call display
│   ├── db/                    # Database layer
│   │   ├── schema.ts          # Drizzle schema
│   │   └── drizzle.ts         # DB connection
│   ├── lib/                   # Core logic
│   │   ├── agent/             # AI routing & orchestration
│   │   ├── tools/             # Exa, Supermemory, Google tools
│   │   ├── auth.ts            # NextAuth config
│   │   └── theme-generator.ts # Personal theme AI
│   └── scripts/               # Utility scripts
├── public/                    # Static assets
├── drizzle.config.ts          # Drizzle ORM config
├── docker-compose.yml         # PostgreSQL setup
└── package.json
```

---

## 🎨 How Personal Themes Work

1. When you onboard, Fractal saves your interests to your user profile
2. A background agent queries your **Supermemory** for personality insights
3. An AI analyzes your data and generates a custom color palette
4. Fractal renders procedural SVG backgrounds and applies your colors
5. Result: A UI that FEELS like you

---

## 🧠 How Agent Routing Works

Every query goes through the **AgentOrchestrator**:

```typescript
User Query → Classifier AI → Tool Selection → Response Generation
                  ↓
        ┌─────────┴─────────┐
        │   General Q?      │ → Gemini (no tool)
        │   Current events?  │ → Exa (web search)
        │   Personal context?│ → Supermemory (recall)
        └───────────────────┘
```

The orchestrator ensures:
- ✅ No unnecessary tool calls
- ✅ Transparent attribution in UI
- ✅ Fast responses

---

## 🌟 Demo Script (2-3 minutes)

See the [Demo Guide](DEMO.md) for a full presentation script showcasing:
- Three-brain AI system (Gemini, Exa, Supermemory)
- Branching conversations
- Graph visualization
- Personal themes

---

## 🤝 Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 🐛 Known Issues & Roadmap

### Known Issues
- [ ] Theme generation can be slow on first load
- [ ] Graph can get cluttered with 100+ nodes
- [ ] Mobile graph interactions need improvement

### Roadmap
- [ ] **Export conversations** as markdown/PDF
- [ ] **Merge branches** - Combine two discussion paths
- [ ] **Voice input** for queries
- [ ] **Collaborative branching** - Multi-user conversations
- [ ] **Conversation search** - Full-text search across all threads
- [ ] **Custom AI agents** - Let users define their own tools

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- **Supermemory** - For the personal memory API
- **Exa** - For blazing-fast web search
- **Google Gemini** - For powerful LLM capabilities
- **Vercel AI SDK** - For seamless AI integration
- **react-force-graph** - For stunning graph visualizations

---

## 📬 Contact

**Aditya Rao**  
🐙 GitHub: [@adityarao97](https://github.com/adityarao97)  
🔗 LinkedIn: [linkedin](https://linkedin.com/in/aditya-rao-cali)  
📧 Email: [email](adi97rao@gmail.com)

---

<div align="center">

### 🌌 *"Your thoughts deserve to branch. Your AI deserves to remember."*

**⭐ Star this repo if Fractal inspired you!**

</div>
