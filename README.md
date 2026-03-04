# ♟️ AI Chess Battle

Watch two AI models battle each other on a chess board — no humans allowed.

Supports **Google Gemini** models and **local Ollama** models (e.g. `llama3:8b`, `mistral`).

---

## 🚀 Quick Start (Docker)

The simplest way to run the full stack (frontend + Ollama):

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/chessLLM.git
cd chessLLM

# 2. Start everything
docker compose up -d

# 3. Pull a model into the Ollama container
docker exec chess-llm-ollama ollama pull llama3:8b

# 4. Open the app
open http://localhost:8080
```

> GPU support: uncomment the `deploy.resources` block in `docker-compose.yml` for NVIDIA GPU acceleration.

---

## 🛠️ Local Development

```bash
# Install dependencies
npm install

# Start the dev server (proxies /api/* to http://localhost:11434)
npm run dev
```

Requires [Ollama](https://ollama.com) running locally for local model support.

---

## 🏗️ Architecture

```
Browser
  └─► Nginx (port 8080)
        ├─► /api/* ──proxy──► Ollama (port 11434)
        └─► /* ──────────► React SPA (Vite build)
```

- **Frontend**: React 19 + Vite + react-chessboard + chess.js
- **AI providers**: Google Gemini (via REST API) and Ollama (local)
- **Proxy**: Vite dev server (dev) / Nginx (production) routes `/api/*` to Ollama

---

## ⚙️ Configuration

| Setting | Description |
|---------|-------------|
| **Provider** | Google Gemini or Ollama (Local) |
| **Model** | Auto-detected from Ollama or selected from Gemini list |
| **API Key** | Required for Gemini; stored in `sessionStorage` only |
| **Move Speed** | Lightning (500ms) → Very Slow (5000ms) |

---

## 🐳 Docker Commands

```bash
# Start
docker compose up -d

# View logs
docker compose logs -f app

# Pull additional Ollama models
docker exec chess-llm-ollama ollama pull mistral
docker exec chess-llm-ollama ollama pull phi3

# Stop
docker compose down
```

---

## 📝 License

MIT
