#!/usr/bin/env python3
"""Builds the JSM HQ "team" block from roles/*.md.

Prints JSON you can paste into a project's .jsmhq/config.json (replacing "team"),
or use --write <project> to update that file in place (a .bak copy is kept).

Mauro runs in Local mode: he writes no app code, saves a 1 GB sandbox, and in Local
mode Claude Code reads your global ~/.claude (CLAUDE.md, skills, Inkdrop MCP).
"""

import argparse
import json
import shutil
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

DOCS_COMMON = [
    "http-intake.logs.us5.datadoghq.com:443",
    "developer.mozilla.org",
    "nextjs.org",
    "react.dev",
    "www.typescriptlang.org",
    "vitest.dev",
    "zod.dev",
]
DOCS_SERVER = [
    "www.prisma.io",
    "www.postgresql.org",
    "learn.microsoft.com",
    "ai.google.dev",
    "github.com",
    "owasp.org",
    "cheatsheetseries.owasp.org",
]
DOCS_UI = ["www.w3.org"]


def role(name):
    """Reads a role file from roles/.

    Args:
        name (str): Role file name without extension.

    Returns:
        str: The role text.
    """
    return (REPO / "roles" / f"{name}.md").read_text(encoding="utf-8").strip()


def build_team():
    """Builds the three agents in JSM HQ's config format.

    Returns:
        list[dict]: The team entries.
    """
    return [
        {
            "id": "mauro",
            "name": "Mauro",
            "role": "Lead",
            "isLead": True,
            "cli": "claude",
            "model": "",
            "mode": "local",
            "color": "#3ee0d0",
            "skills": ["lead-delegation", "coninsa-delivery", "qa-docs", "inkdrop-journal"],
            "roleMd": role("mauro"),
            "sandbox": {
                "resources": {"cpus": 2, "memoryGb": 1},
                "allow": DOCS_COMMON + DOCS_SERVER,
                "deny": [],
            },
            "workspacePath": None,
            "mcp": [],
        },
        {
            "id": "camilin",
            "name": "Camilin",
            "role": "UI Developer",
            "isLead": False,
            "cli": "claude",
            "model": "",
            "mode": "sandbox",
            "color": "#29adff",
            "skills": ["camilin-frontend", "coninsa-brand", "qa-docs"],
            "roleMd": role("camilin"),
            "sandbox": {
                "resources": {"cpus": 4, "memoryGb": 2},
                "allow": DOCS_COMMON + DOCS_UI,
                "deny": [],
            },
            "workspacePath": None,
            "mcp": [],
        },
        {
            "id": "nana",
            "name": "Nana",
            "role": "Server Developer",
            "isLead": False,
            "cli": "claude",
            "model": "",
            "mode": "sandbox",
            "color": "#ffd23a",
            "skills": ["nana-backend", "coninsa-stack", "qa-docs"],
            "roleMd": role("nana"),
            "sandbox": {
                "resources": {"cpus": 4, "memoryGb": 2},
                "allow": DOCS_COMMON + DOCS_SERVER,
                "deny": [],
            },
            "workspacePath": None,
            "mcp": [],
        },
    ]


def merge_team(current, template):
    """Applies the template roles while keeping each agent's own settings.

    Keeps the model, effort and any other key the template doesn't define (set in
    HQ's Settings), so re-running this script never resets them.

    Args:
        current (list[dict]): The team currently in .jsmhq/config.json.
        template (list[dict]): The team built from roles/*.md.

    Returns:
        list[dict]: The merged team.
    """
    existing = {agent.get("id"): agent for agent in current}
    merged = []
    for agent in template:
        old = existing.get(agent["id"], {})
        new = {**old, **agent}
        if old.get("model"):
            new["model"] = old["model"]
        merged.append(new)
    return merged


def main():
    """Parses arguments and prints or writes the team block."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", metavar="PROJECT", help="update PROJECT/.jsmhq/config.json")
    args = parser.parse_args()

    team = build_team()
    if not args.write:
        print(json.dumps({"team": team}, indent=2, ensure_ascii=False))
        return

    config_path = Path(args.write).expanduser() / ".jsmhq" / "config.json"
    if not config_path.exists():
        raise SystemExit(f"{config_path} not found. Run JSM HQ once in the project first.")
    shutil.copy(config_path, config_path.with_suffix(".json.bak"))
    config = json.loads(config_path.read_text(encoding="utf-8"))
    config["team"] = merge_team(config.get("team", []), team)
    project = Path(args.write).expanduser()
    review_tool = "coderabbit" if (project / ".coderabbit.yaml").exists() else "human"
    config.setdefault("workflow", {}).setdefault("merge", {})["by"] = "human"
    config["workflow"].setdefault("review", {}).update({"enabled": True, "tool": review_tool})
    config_path.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {config_path} (backup: {config_path.with_suffix('.json.bak').name}).")
    print(f"Review tool: {review_tool}. Models and other per-agent settings were kept.")
    print("Restart the agents in HQ so they pick up the new roles.")


if __name__ == "__main__":
    main()
