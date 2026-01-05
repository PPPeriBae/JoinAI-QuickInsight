# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## claude code 智能体运行规范

**请用中文跟我交互**

## Project Overview

**JoinAI Vibe Coding** is an AI-powered code generation platform with three distinct frontends:
- **UI Frontend** (port 3010): AI-driven React component generation with live preview
- **PPT Frontend** (port 3011): Document-to-PowerPoint conversion with AI outline generation
- **Report Frontend** (port 3012): AI report generation with BoCha search integration

All frontends share a unified FastAPI backend (port 8079) with MongoDB for persistence.

## Development Commands

### Frontend Development (all three frontends use identical commands)

```bash
# UI Frontend (ui-front/)
cd ui-front && npm run dev          # Start dev server on port 3010
cd ui-front && npm run build        # Production build
cd ui-front && npm run lint         # ESLint

# PPT Frontend (ppt-front/)
cd ppt-front && npm run dev         # Start dev server on port 3011
cd ppt-front && npm run build       # Production build
cd ppt-front && npm run lint        # ESLint

# Report Frontend (report-front/)
cd report-front && npm run dev      # Start dev server on port 3012
cd report-front && npm run build    # Production build
cd report-front && npm run lint     # ESLint
```

### Backend Development

```bash
# From backend/ directory
cd backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8079

# Run tests
pytest
pytest tests/test_specific.py       # Run specific test file
pytest -v                            # Verbose output
```

### Docker Deployment

```bash
# Development mode (hot reload enabled)
./deploy-offline.sh dev

# Production mode
./deploy-offline.sh prod

# Service management
./deploy-offline.sh start           # Start all services
./deploy-offline.sh stop            # Stop all services
./deploy-offline.sh restart         # Restart all services
./deploy-offline.sh status          # Check service status
./deploy-offline.sh logs            # View all logs
./deploy-offline.sh clean           # Clean up containers/networks

# Individual service control
./deploy-offline.sh start-backend
./deploy-offline.sh start-ui-front
./deploy-offline.sh start-ppt-front
./deploy-offline.sh start-report-front
./deploy-offline.sh logs-backend
./deploy-offline.sh logs-ui-front
```

**Important**: Before deployment, edit `deploy-offline.sh` and set `IMAGE_TAG` based on CPU architecture:
- ARM64 (Apple M1/M2/M3): `IMAGE_TAG="arm64-v5"`
- AMD64 (Intel/AMD): `IMAGE_TAG="amd64-v5"`

## Architecture Overview

### Backend Architecture (FastAPI)

**Entry Point**: [backend/app/main.py](backend/app/main.py)

**Core Routers** (all mounted under `/agentV2/general-agent/vibe-coding/backend/api/`):
- **ai**: UI code generation with streaming responses
- **projects**: Project CRUD operations
- **ppt**: PPT outline generation and conversion
- **report**: Report generation with BoCha search integration
- **chat**: Unified chat interface across all frontends
- **blacklist**: Domain blacklist management for anti-hotlinking
- **admin**, **stats**, **logs**: Administrative functions

**Key Services** ([backend/app/services/](backend/app/services/)):
- `bocha_search.py`: BoCha search API integration (public/internal)
- `bocha_image_search.py`: Image search functionality
- `blacklist_manager.py`: Domain blacklist persistence
- `anti_hotlink_detector.py`: Detects and blocks hotlinked images
- `chat_session_service.py`: Chat session persistence with MongoDB
- `stats_service.py`: Usage analytics

**Streaming Architecture**:
All AI endpoints return Server-Sent Events (SSE) for real-time streaming. The backend uses `asyncio` and `yield` to stream responses from OpenAI-compatible APIs (DeepSeek, Qwen, etc.).

**Session Management**:
No traditional authentication - sessions are managed via browser session IDs stored in MongoDB. Session expiry is configurable via `SESSION_EXPIRE_DAYS` in `.env`.

### Frontend Architecture (Next.js 15.3.3)

**Framework**: Next.js App Router with TypeScript 5

**Key Technologies**:
- **Editor**: Monaco Editor (offline-capable, bundled in `shared/public/monaco-editor/`)
- **State Management**: React Context + TanStack Query v5
- **UI Components**: Shadcn/ui + Radix UI + Tailwind CSS
- **Streaming**: Custom SSE handlers for AI response streaming

**Component Organization**:
- `app/`: Next.js App Router pages and layouts
- `components/`: Reusable React components (editor, UI primitives, modals)
- `lib/`: API clients, utilities, types
- `hooks/`: Custom React hooks

**Shared Resources** ([shared/](shared/)):
- `public/monaco-editor/`: Offline Monaco Editor bundle (required for code editing)
- `public/fonts/`: Custom fonts
- `types/`: Shared TypeScript definitions across frontends

### Database Schema (MongoDB)

**Collections**:
- `projects`: UI generation projects (code, preview state, metadata)
- `ppt_projects`: PPT projects (outlines, slides, documents)
- `report_projects`: Report projects (drafts, final reports, references)
- `chat_sessions`: Chat message history across all frontends
- `blacklist_domains`: Blocked domains for anti-hotlinking
- `sessions`: Browser session metadata
- `stats`: Usage statistics and API call logs

## Configuration

**Primary Config**: [.env](.env) at repository root

**Critical Environment Variables**:
- `MONGODB_URI`: MongoDB connection string
- `BACKEND_PORT`: Backend API port (default: 8079)
- `FRONTEND_PORT`, `PPT_FRONTEND_PORT`, `REPORT_FRONTEND_PORT`: Frontend ports
- AI Model configs: `DEEPSEEK_API_KEY`, `QWEN_CODER_API_KEY`, custom base URLs
- BoCha search: `BOCHA_ENV` (dev=public, prod=internal), `BOCHA_API_KEY`

**Backend Config**: [backend/app/config.py](backend/app/config.py)
Uses `pydantic-settings` to load from `.env` with type validation.

## Common Workflows

### Adding a New AI Model

1. Add API credentials to `.env` (e.g., `NEW_MODEL_BASE_URL`, `NEW_MODEL_API_KEY`)
2. Update [backend/app/config.py](backend/app/config.py) to load new settings
3. Modify relevant router ([ai.py](backend/app/routers/ai.py), [ppt.py](backend/app/routers/ppt.py), or [chat_router.py](backend/app/routers/chat_router.py))
4. Add model selection logic in frontend components

### Extending BoCha Search

BoCha search has dual environments configured via `BOCHA_ENV`:
- **dev**: Public BoCha API (`bocha_ai_search.py`, `bocha_web_search.py`)
- **prod**: Internal PanZhi API (`bocha_internal_search.py`)

The unified client [bocha_unified_client.py](backend/app/services/bocha_unified_client.py) auto-switches based on `BOCHA_ENV`. To add new search capabilities, extend the service classes and update `bocha_search.py`.

### Working with Streaming Responses

All AI endpoints use SSE (Server-Sent Events). Backend pattern:

```python
async def stream_ai_response():
    async for chunk in ai_client.stream(...):
        yield f"data: {json.dumps(chunk)}\n\n"
```

Frontend pattern (using `fetch` + `ReadableStream`):

```typescript
const response = await fetch(url);
const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const text = decoder.decode(value);
  // Process SSE events
}
```

### Modifying API Routes

Backend routes follow a consistent pattern:
1. Define router in `backend/app/routers/`
2. Register in [backend/app/main.py](backend/app/main.py) with `app.include_router()`
3. All routes must include prefix `/agentV2/general-agent/vibe-coding/backend/api/`

Frontend API calls must match these prefixes exactly (defined in frontend `.env` files).

## Testing

**Backend**: Uses pytest with async support (`pytest-asyncio`)

```bash
cd backend
pytest                              # Run all tests
pytest tests/test_ai.py -v         # Run specific test with verbose output
pytest -k "test_stream"            # Run tests matching pattern
```

**Frontend**: ESLint for linting, no comprehensive test suite currently configured.

## Special Considerations

### Monaco Editor Offline Bundle

Monaco Editor is bundled offline in [shared/public/monaco-editor/](shared/public/monaco-editor/). If upgrading Monaco, ensure the offline bundle is regenerated and copied to `shared/public/`.

### Multi-Frontend Coordination

All three frontends are independent Next.js apps with identical dependency versions (see `package.json` files). When updating shared dependencies (React, Next.js, Tailwind), update **all three** `package.json` files in sync.

### Session-Based Architecture

No user authentication exists. Sessions are identified by browser-generated session IDs. When debugging user-specific issues, query MongoDB using session ID from frontend localStorage.

### Anti-Hotlinking System

The [blacklist_manager.py](backend/app/services/blacklist_manager.py) and [anti_hotlink_detector.py](backend/app/services/anti_hotlink_detector.py) work together to detect and block external images. When images fail to load, check:
1. Blacklist domains in MongoDB `blacklist_domains` collection
2. Detector logs in backend console
3. Image URLs in network DevTools

### Docker Multi-Service Architecture

The offline Docker image runs 4+ services via Supervisor:
- Backend (uvicorn)
- UI Frontend (Next.js)
- PPT Frontend (Next.js)
- Report Frontend (Next.js)
- MongoDB

Check Supervisor status inside container: `docker exec <container> supervisorctl status`

## Deployment Notes

**Production Checklist**:
1. Set `IMAGE_TAG` in `deploy-offline.sh` for correct CPU architecture
2. Configure `.env` with production API keys and MongoDB URI
3. Set `DEBUG=false` in backend config for production
4. Run `./deploy-offline.sh prod` (not `dev`)
5. Verify MongoDB data persistence via Docker volumes

**Port Mapping**:
- 3010: UI Frontend
- 3011: PPT Frontend
- 3012: Report Frontend
- 8079: Backend API
- 27017: MongoDB (internal only)

## Git Workflow

**Current Branch**: `report-yjy` (feature branch for report functionality)
**Main Branch**: `main`

When committing changes related to DeepInsight/Report features, ensure commits go to `report-yjy` branch before merging to `main`.
