import logging
import requests
from flask import Blueprint, jsonify, request, current_app, g
from middleware.auth_middleware import require_auth

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.DEBUG)

onboard_bp = Blueprint("onboard", __name__)


# ─────────────────────────────────────────────────────────────────────────────
# AI Helpers
# ─────────────────────────────────────────────────────────────────────────────

def call_ai(provider, gemini_key, groq_key, prompt):
    """Route to the right AI provider."""
    if provider == "groq" and groq_key:
        return call_groq(groq_key, prompt)
    elif gemini_key:
        return call_gemini(gemini_key, prompt)
    return "No valid AI provider configured. Check your API keys in .env."


def call_gemini(api_key, prompt):
    logger.info("[GEMINI] Sending request...")
    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-1.5-flash')
        response = model.generate_content(prompt)
        logger.info(f"[GEMINI] OK. Response length: {len(response.text)}")
        return response.text
    except Exception as e:
        logger.error(f"[GEMINI] ERROR: {type(e).__name__}: {e}", exc_info=True)
        return f"**Gemini Error:** `{type(e).__name__}: {e}`"


def call_groq(api_key, prompt):
    logger.info("[GROQ] Sending request...")
    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        chat_completion = client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model="llama-3.1-8b-instant",
        )
        result = chat_completion.choices[0].message.content
        logger.info(f"[GROQ] OK. Response length: {len(result)}")
        return result
    except Exception as e:
        logger.error(f"[GROQ] ERROR: {type(e).__name__}: {e}", exc_info=True)
        return f"**Groq Error:** `{type(e).__name__}: {e}`"


# ─────────────────────────────────────────────────────────────────────────────
# ROUTE 1: Setup Guide (Onboard slide)
# ─────────────────────────────────────────────────────────────────────────────

@onboard_bp.route("/setup-guide", methods=["POST"])
@require_auth
def generate_setup_guide():
    data = request.get_json() or {}
    repo_full_name = data.get("repo_full_name")
    provider = data.get("provider", current_app.config.get("AI_PROVIDER", "gemini"))

    logger.info(f"[SETUP] Called | repo={repo_full_name} | provider={provider}")

    if not repo_full_name:
        return jsonify({"error": "missing_repo", "message": "repo_full_name is required"}), 400

    user = g.current_user
    if not user.github_access_token:
        return jsonify({"error": "no_token", "message": "User has no GitHub access token"}), 400

    # Fetch README
    logger.info(f"[SETUP] Fetching README for {repo_full_name}...")
    try:
        gh_resp = requests.get(
            f"https://api.github.com/repos/{repo_full_name}/readme",
            headers={
                "Authorization": f"Bearer {user.github_access_token}",
                "Accept": "application/vnd.github.raw",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            timeout=10,
        )
        logger.info(f"[SETUP] README status: {gh_resp.status_code}")
        if gh_resp.status_code == 404:
            readme_text = "This repository has no README.md file."
        else:
            gh_resp.raise_for_status()
            readme_text = gh_resp.text
    except Exception as e:
        logger.error(f"[SETUP] README fetch failed: {e}", exc_info=True)
        return jsonify({"error": "github_error", "message": f"Could not fetch README: {e}"}), 502

    gemini_key = current_app.config.get("GEMINI_API_KEY", "")
    groq_key = current_app.config.get("GROQ_API_KEY", "")
    logger.info(f"[SETUP] Keys: gemini={'yes' if gemini_key else 'NO'}, groq={'yes' if groq_key else 'NO'}")

    prompt = f"""You are an expert developer assistant helping a new contributor onboard.
Read the following README.md and produce a clear, numbered step-by-step guide for running this project LOCALLY.
Cover: prerequisites, installation commands, environment setup, and how to start the app.
Use markdown with code blocks for commands. Be concise and beginner-friendly.

README:
{readme_text[:8000]}
"""
    guide = call_ai(provider, gemini_key, groq_key, prompt)
    logger.info(f"[SETUP] Done. Guide length: {len(guide)}")
    return jsonify({"setup_guide": guide}), 200


# ─────────────────────────────────────────────────────────────────────────────
# ROUTE 2: Commit Analysis (Explore slide)
# ─────────────────────────────────────────────────────────────────────────────

@onboard_bp.route("/commit-analysis", methods=["POST"])
@require_auth
def analyze_commits():
    data = request.get_json() or {}
    repo_full_name = data.get("repo_full_name")
    provider = data.get("provider", current_app.config.get("AI_PROVIDER", "gemini"))

    logger.info(f"[COMMITS] Called | repo={repo_full_name} | provider={provider}")

    if not repo_full_name:
        return jsonify({"error": "missing_repo", "message": "repo_full_name is required"}), 400

    user = g.current_user
    if not user.github_access_token:
        return jsonify({"error": "no_token", "message": "No GitHub access token"}), 400

    github_headers = {
        "Authorization": f"Bearer {user.github_access_token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    # Fetch last 10 commits
    logger.info(f"[COMMITS] Fetching commits for {repo_full_name}...")
    try:
        commits_resp = requests.get(
            f"https://api.github.com/repos/{repo_full_name}/commits",
            params={"per_page": 10},
            headers=github_headers,
            timeout=10,
        )
        logger.info(f"[COMMITS] Commits list status: {commits_resp.status_code}")
        commits_resp.raise_for_status()
        commits_list = commits_resp.json()
    except Exception as e:
        logger.error(f"[COMMITS] Failed to fetch commits: {e}", exc_info=True)
        return jsonify({"error": "github_error", "message": f"Could not fetch commits: {e}"}), 502

    # Build commit summaries (message + files changed — NOT full diffs)
    commits_data = []
    for c in commits_list:
        sha = c["sha"]
        commit_info = {
            "sha": sha[:7],
            "message": c["commit"]["message"].split("\n")[0],  # First line only
            "author": c["commit"]["author"]["name"],
            "date": c["commit"]["author"]["date"],
            "url": c.get("html_url", ""),
        }

        # Fetch shallow detail: just stats + file names (no full patch)
        try:
            detail_resp = requests.get(
                f"https://api.github.com/repos/{repo_full_name}/commits/{sha}",
                headers={**github_headers, "Accept": "application/vnd.github+json"},
                timeout=8,
            )
            if detail_resp.status_code == 200:
                detail = detail_resp.json()
                stats = detail.get("stats", {})
                files = detail.get("files", [])
                commit_info["additions"] = stats.get("additions", 0)
                commit_info["deletions"] = stats.get("deletions", 0)
                commit_info["files_changed"] = [f["filename"] for f in files[:6]]
            else:
                commit_info["additions"] = 0
                commit_info["deletions"] = 0
                commit_info["files_changed"] = []
        except Exception as e:
            logger.warning(f"[COMMITS] Could not fetch detail for {sha}: {e}")
            commit_info["additions"] = 0
            commit_info["deletions"] = 0
            commit_info["files_changed"] = []

        commits_data.append(commit_info)

    logger.info(f"[COMMITS] Fetched {len(commits_data)} commits. Sending to AI...")

    # Build AI prompt from commit metadata only (no full code)
    commit_lines = []
    for i, c in enumerate(commits_data):
        files_str = ", ".join(c["files_changed"]) if c["files_changed"] else "—"
        commit_lines.append(
            f"{i+1}. [{c['sha']}] {c['message']} | by {c['author']} | +{c['additions']} -{c['deletions']} lines | files: {files_str}"
        )
    commits_text = "\n".join(commit_lines)

    prompt = f"""You are a senior software engineer reviewing the recent commit history of a GitHub repository.
Based on the last 10 commits (message, author, lines changed, files touched), provide:

1. **Project Overview**: What kind of project is this? What is being built?
2. **Key Commits**: Identify the 3-5 most important/impactful commits and explain WHY in plain English.
3. **Development Patterns**: Any observations about coding patterns, team activity, or progress?

Keep the language simple, clear, and beginner-friendly. Use markdown formatting.

COMMIT HISTORY:
{commits_text}
"""

    gemini_key = current_app.config.get("GEMINI_API_KEY", "")
    groq_key = current_app.config.get("GROQ_API_KEY", "")
    analysis = call_ai(provider, gemini_key, groq_key, prompt)

    logger.info(f"[COMMITS] AI analysis done. Length={len(analysis)}")

    return jsonify({
        "commits": commits_data,
        "analysis": analysis
    }), 200


# ─────────────────────────────────────────────────────────────────────────────
# ROUTE 3: Commit Classification (Deploy/Classify slide)
# ─────────────────────────────────────────────────────────────────────────────

CATEGORIES = ["Feature", "Bug", "UI", "Test", "Performance", "Refactor", "Docs", "Chore"]

def _fetch_commits_with_details(repo_full_name, github_headers):
    """Shared helper: fetch last 10 commits + per-commit stats."""
    commits_resp = requests.get(
        f"https://api.github.com/repos/{repo_full_name}/commits",
        params={"per_page": 10},
        headers=github_headers,
        timeout=10,
    )
    commits_resp.raise_for_status()
    commits_list = commits_resp.json()

    commits_data = []
    for c in commits_list:
        sha = c["sha"]
        info = {
            "sha": sha[:7],
            "full_sha": sha,
            "message": c["commit"]["message"].split("\n")[0],
            "author": c["commit"]["author"]["name"],
            "date": c["commit"]["author"]["date"],
            "url": c.get("html_url", ""),
            "additions": 0,
            "deletions": 0,
            "files_changed": [],
        }
        try:
            d = requests.get(
                f"https://api.github.com/repos/{repo_full_name}/commits/{sha}",
                headers={**github_headers, "Accept": "application/vnd.github+json"},
                timeout=8,
            ).json()
            info["additions"] = d.get("stats", {}).get("additions", 0)
            info["deletions"] = d.get("stats", {}).get("deletions", 0)
            info["files_changed"] = [f["filename"] for f in d.get("files", [])[:6]]
        except Exception:
            pass
        commits_data.append(info)
    return commits_data


@onboard_bp.route("/classify-commits", methods=["POST"])
@require_auth
def classify_commits():
    data = request.get_json() or {}
    repo_full_name = data.get("repo_full_name")
    provider = data.get("provider", current_app.config.get("AI_PROVIDER", "gemini"))

    logger.info(f"[CLASSIFY] Called | repo={repo_full_name} | provider={provider}")

    if not repo_full_name:
        return jsonify({"error": "missing_repo", "message": "repo_full_name is required"}), 400

    user = g.current_user
    if not user.github_access_token:
        return jsonify({"error": "no_token", "message": "No GitHub access token"}), 400

    github_headers = {
        "Authorization": f"Bearer {user.github_access_token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }

    try:
        commits_data = _fetch_commits_with_details(repo_full_name, github_headers)
    except Exception as e:
        logger.error(f"[CLASSIFY] Fetch failed: {e}", exc_info=True)
        return jsonify({"error": "github_error", "message": str(e)}), 502

    logger.info(f"[CLASSIFY] Fetched {len(commits_data)} commits. Prompting AI...")

    # Build commit lines for AI
    lines = []
    for i, c in enumerate(commits_data):
        files_str = ", ".join(c["files_changed"]) if c["files_changed"] else "—"
        lines.append(f'{i}: sha={c["sha"]} msg="{c["message"]}" files={files_str} +{c["additions"]} -{c["deletions"]}')
    commits_text = "\n".join(lines)

    categories_str = ", ".join(CATEGORIES)
    prompt = f"""You are a developer tools assistant classifying Git commits.

Classify EACH of the following commits into EXACTLY ONE of these categories:
{categories_str}

Rules:
- Feature: new functionality added
- Bug: fixes a crash, error, or wrong behaviour
- UI: visual/styling changes (CSS, layout, components)
- Test: adding/updating tests
- Performance: speed or efficiency improvements
- Refactor: code restructuring without behaviour change
- Docs: documentation, README, comments
- Chore: build, CI, dependencies, project setup

Respond ONLY with a valid JSON object mapping the index (0-9) to a category string.
Example: {{"0": "Feature", "1": "Bug", "2": "UI"}}

Commits:
{commits_text}
"""
    gemini_key = current_app.config.get("GEMINI_API_KEY", "")
    groq_key = current_app.config.get("GROQ_API_KEY", "")
    raw = call_ai(provider, gemini_key, groq_key, prompt)
    logger.info(f"[CLASSIFY] AI raw response: {raw[:300]}")

    # Parse AI JSON response robustly
    import json, re
    category_map = {}
    try:
        # Extract JSON from response (AI sometimes wraps in markdown)
        json_match = re.search(r'\{[^{}]+\}', raw, re.DOTALL)
        if json_match:
            category_map = json.loads(json_match.group())
    except Exception as e:
        logger.error(f"[CLASSIFY] JSON parse failed: {e}. Raw: {raw[:200]}")

    # Attach category to each commit
    for i, c in enumerate(commits_data):
        cat = category_map.get(str(i), "Chore")
        if cat not in CATEGORIES:
            cat = "Chore"
        c["category"] = cat

    logger.info(f"[CLASSIFY] Done. Categories: {[c['category'] for c in commits_data]}")
    return jsonify({"commits": commits_data, "categories": CATEGORIES}), 200
