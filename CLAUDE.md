# CLAUDE.md — Auto-GPT Development Guide

## Project Overview

Auto-GPT is an open-source autonomous AI agent framework that makes GPT-4 operate independently. It chains LLM "thoughts" to autonomously achieve goals set by the user.

- **Package name:** `agpt`
- **Version:** 0.3.0
- **Python:** 3.10+ required
- **License:** MIT
- **Build system:** hatchling (configured in `pyproject.toml`)
- **Documentation:** https://docs.agpt.co/ (MkDocs, deployed via GitHub Actions)

## Repository Structure

```
Auto-GPT/
├── autogpt/                # Core source code
│   ├── agent/              # Agent logic and execution loop
│   ├── commands/           # Command modules the agent can execute
│   │   ├── analyze_code.py
│   │   ├── execute_code.py
│   │   ├── file_operations.py
│   │   ├── git_operations.py
│   │   ├── google_search.py
│   │   ├── image_gen.py
│   │   ├── web_selenium.py
│   │   ├── web_playwright.py
│   │   └── ...             # audio_text, improve_code, twitter, etc.
│   ├── config/             # Configuration and settings
│   ├── llm/                # LLM provider integration (OpenAI)
│   ├── memory/             # Pluggable memory backends (Redis, local)
│   ├── memory_management/  # Memory management utilities
│   ├── processing/         # Input/output processing
│   ├── prompts/            # Prompt templates and generation
│   ├── workspace/          # Sandboxed file workspace
│   ├── json_utils/         # JSON parsing utilities
│   ├── speech/             # Text-to-speech support
│   ├── log_cycle/          # Log cycling utilities
│   ├── url_utils/          # URL handling utilities
│   ├── plugins.py          # Plugin system
│   ├── cli.py              # Click CLI entry point
│   ├── main.py             # Main application logic
│   ├── app.py              # Application setup
│   ├── __main__.py         # Module entry point
│   ├── configurator.py     # Interactive configuration
│   ├── setup.py            # Agent setup flow
│   ├── singleton.py        # Singleton pattern utility
│   ├── logs.py             # Logging configuration
│   ├── spinner.py          # CLI spinner
│   └── utils.py            # General utilities
├── tests/                  # Test suite
│   ├── unit/               # Unit tests
│   ├── integration/        # Integration tests (with VCR cassettes)
│   ├── mocks/              # Mock fixtures
│   ├── vcr/                # VCR cassettes (recorded HTTP interactions)
│   ├── conftest.py         # Shared pytest fixtures
│   ├── test_agent.py       # Agent tests
│   ├── test_commands.py    # Command tests
│   ├── test_config.py      # Config tests
│   └── ...                 # test_workspace, test_utils, test_logs, etc.
├── docs/                   # MkDocs documentation source
├── plugins/                # Plugin directory
├── scripts/                # Utility scripts (check_requirements.py, etc.)
├── benchmark/              # Performance testing
├── data/                   # Data directory
├── .github/                # CI workflows, PR templates, CODEOWNERS
├── .devcontainer/          # VS Code dev container config
├── Dockerfile              # Two-stage Docker build (dev/release)
├── docker-compose.yml      # Local dev with Redis backend
├── pyproject.toml          # Build config, black/isort settings
├── requirements.txt        # Python dependencies
├── .env.template           # Environment variable template
├── .pre-commit-config.yaml # Pre-commit hook config
├── .flake8                 # Flake8 linting rules
├── mkdocs.yml              # Documentation site config
├── run.sh                  # Run script (checks deps, launches agent)
└── run_continuous.sh       # Continuous mode wrapper
```

## Development Setup

### Local Setup

```bash
# Install dependencies
pip install -r requirements.txt

# Copy and configure environment
cp .env.template .env
# Edit .env — at minimum set OPENAI_API_KEY

# Run the agent
python -m autogpt
# Or use the run script (auto-checks dependencies):
./run.sh
# Continuous mode:
./run.sh --continuous
```

### Docker Setup

```bash
# Run with Redis memory backend
docker-compose run auto-gpt

# Build dev image
docker build --build-arg BUILD_TYPE=dev -t auto-gpt .

# Build release image
docker build --build-arg BUILD_TYPE=release -t auto-gpt .
```

### VS Code Dev Container

A `.devcontainer/` configuration is provided for VS Code Remote Containers with Python, Node, and Git pre-installed.

## Testing

**Framework:** pytest with plugins (pytest-cov, pytest-asyncio, pytest-benchmark, pytest-integration, pytest-mock, pytest-recording/vcrpy, pytest-xdist)

```bash
# Run all tests
pytest

# Skip integration tests (fastest for local dev)
pytest --without-integration

# Skip slow integration tests only
pytest --without-slow-integration

# With coverage report
pytest --cov=autogpt --without-integration --without-slow-integration

# Parallel execution with full coverage
pytest -n auto --cov=autogpt --cov-report term-missing --cov-report xml
```

### Test Organization

- **Unit tests:** `tests/unit/` and `tests/test_*.py` files at the top level
- **Integration tests:** `tests/integration/` — use VCR cassettes to record/replay HTTP interactions
- **Fixtures:** `tests/conftest.py` provides `workspace`, `config`, and `api_manager` fixtures
- **Mocks:** `tests/mocks/` for shared mock objects

### VCR Cassettes

Integration tests use `pytest-recording` (vcrpy) to record and replay HTTP interactions. Cassettes are stored in `tests/vcr/`. CI automatically commits new cassettes to feature branches.

## Code Style and Formatting

### Formatters (enforced via pre-commit hooks)

| Tool | Config | Key Settings |
|------|--------|-------------|
| **black** | `pyproject.toml` | line-length=88, target=py310 |
| **isort** | `pyproject.toml` | profile=black, line-length=88 |
| **flake8** | `.flake8` | rules: E303,W293,W291,W292,E305,E231,E302; max-line-length=88 |

### Running Formatters

```bash
# Format code
black .
isort .

# Check without modifying
black --check .
isort --check .

# Lint
flake8
```

### Pre-commit Hooks

Configured in `.pre-commit-config.yaml`. Runs automatically on commit:
1. Large file check (500KB limit)
2. Merge conflict detection
3. isort (import sorting)
4. black (code formatting)
5. pytest (without integration tests, with coverage)

Install hooks: `pre-commit install`

## Architecture

### Execution Flow

```
cli.py (Click CLI)
  → main.py (main loop)
    → agent/ (Agent class)
      → prompts/ (build prompt from goals + context)
        → llm/ (call OpenAI API)
          → commands/ (execute chosen action)
            → memory/ (store results)
              → [loop back to agent]
```

### Key Components

- **Agent** (`autogpt/agent/`): Core agent loop — receives goals, generates prompts, calls LLM, parses responses, executes commands, and stores results in memory.
- **Commands** (`autogpt/commands/`): Individual action modules. Each command is a function the agent can invoke (file I/O, code execution, web browsing, search, git, image generation, etc.).
- **LLM** (`autogpt/llm/`): Wraps OpenAI API calls. Handles token counting, chat completion, and API key management.
- **Memory** (`autogpt/memory/`): Pluggable backends. Redis for persistent storage, local for development. Configured via `MEMORY_BACKEND` in `.env`.
- **Workspace** (`autogpt/workspace/`): Sandboxed file system. All agent file operations are restricted to the workspace directory (controlled by `RESTRICT_TO_WORKSPACE` setting).
- **Plugins** (`autogpt/plugins.py`): Extension system for adding capabilities without modifying core code.
- **Config** (`autogpt/config/`): Loads settings from `.env` file and provides them throughout the application.

### Environment Configuration

Key settings in `.env` (see `.env.template` for full list):

- `OPENAI_API_KEY` — Required. OpenAI API key.
- `MEMORY_BACKEND` — Memory backend (`redis` or `local`). Default: local.
- `RESTRICT_TO_WORKSPACE` — Sandbox file operations. Default: True.
- `EXECUTE_LOCAL_COMMANDS` — Allow shell command execution. Default: False.
- `HEADLESS_BROWSER` — Run browser in headless mode. Default: True.

## CI/CD

GitHub Actions workflows in `.github/workflows/`:

| Workflow | Trigger | Purpose |
|----------|---------|---------|
| `ci.yml` | push to master, PRs | Lint (flake8, black, isort) + test with coverage + Codecov |
| `docker-ci.yml` | push to master, PRs | Build dev and release Docker images |
| `docker-release.yml` | releases | Push images to Docker Hub |
| `benchmarks.yml` | manual | Performance benchmarking |
| `documentation-release.yml` | releases | Deploy MkDocs to docs.agpt.co |

## Conventions for AI Assistants

### Code Changes

- **Atomic changes:** Each PR/commit should address a single, focused change.
- **No drive-by fixes:** Don't include unrelated formatting, refactoring, or cleanup.
- **Non-essential features → plugins:** New commands that aren't core should be plugins.
- **Workspace sandboxing:** File operations should go through the workspace system, not raw `os` paths.
- **Python 3.10:** Use 3.10 features but don't require 3.11+.

### Testing Requirements

- All new code needs tests.
- Run `pytest --without-integration` before committing to verify nothing breaks.
- Use VCR cassettes for any new HTTP-calling integration tests.
- Pre-commit hooks will run tests automatically — don't skip them.

### Style Checklist

- Run `black .` and `isort .` before committing.
- Ensure `flake8` passes with no errors.
- Line length limit: 88 characters.
- Import order: stdlib → third-party → first-party → local (enforced by isort).

### PR Guidelines

- Follow the PR template in `.github/PULL_REQUEST_TEMPLATE.md`.
- Include clear description of what changed and why.
- Document potential risks.
- Ensure CI passes (lint + tests + Docker build).
