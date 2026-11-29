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
]
DOCS_BACKEND = [
    "docs.djangoproject.com",
    "www.django-rest-framework.org",
    "docs.pytest.org",
    "pytest-django.readthedocs.io",
    "docs.celeryq.dev",
    "pandas.pydata.org",
    "www.postgresql.org",
    "owasp.org",
    "cheatsheetseries.owasp.org",
    "releases.astral.sh:443",
]
DOCS_DBT = ["www.getdbt.com", "docs.getdbt.com"]
DOCS_FRONTEND = [
    "vuejs.org",
    "pinia.vuejs.org",
    "router.vuejs.org",
    "test-utils.vuejs.org",
    "vitest.dev",
    "vue-i18n.intlify.dev",
    "www.typescriptlang.org",
    "axios-http.com",
]


def role(name):
    """Reads a role file from roles/.

    Args:
        name (str): Role file name without extension.

    Returns:
        str: The role text.
    """
    return (REPO / "roles" / f"{name}.md").read_text(encoding="utf-8").strip()


def build_team(dbt=False):
    """Builds the three agents in JSM HQ's config format.

    Args:
        dbt (bool): Whether Nana gets the dbt docs and skills.

    Returns:
        list[dict]: The team entries.
    """
    nana_skills = ["nana-backend", "django", "python", "pytest"]
    nana_allow = DOCS_COMMON + DOCS_BACKEND
    if dbt:
        nana_skills += ["using-dbt-for-analytics-engineering", "adding-dbt-unit-test"]
        nana_allow += DOCS_DBT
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
            "skills": ["lead-delegation", "teaching-mode", "inkdrop-journal"],
            "roleMd": role("mauro"),
            "sandbox": {
                "resources": {"cpus": 2, "memoryGb": 1},
                "allow": DOCS_COMMON + DOCS_BACKEND + DOCS_FRONTEND,
                "deny": [],
            },
            "workspacePath": None,
            "mcp": [],
        },
        {
            "id": "camilin",
            "name": "Camilin",
            "role": "Frontend Developer",
            "isLead": False,
            "cli": "claude",
            "model": "",
            "mode": "sandbox",
            "color": "#29adff",
            "skills": ["camilin-frontend", "vue", "coninsa-brand"],
            "roleMd": role("camilin"),
            "sandbox": {
                "resources": {"cpus": 4, "memoryGb": 1.5},
                "allow": DOCS_COMMON + DOCS_FRONTEND,
                "deny": [],
            },
            "workspacePath": None,
            "mcp": [],
        },
        {
            "id": "nana",
            "name": "Nana",
            "role": "Backend Developer",
            "isLead": False,
            "cli": "claude",
            "model": "",
            "mode": "sandbox",
            "color": "#ffd23a",
            "skills": nana_skills,
            "roleMd": role("nana"),
            "sandbox": {
                "resources": {"cpus": 4, "memoryGb": 2},
                "allow": nana_allow,
                "deny": [],
            },
            "workspacePath": None,
            "mcp": [],
        },
    ]


def main():
    """Parses arguments and prints or writes the team block."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dbt", action="store_true", help="give Nana dbt docs/skills")
    parser.add_argument("--write", metavar="PROJECT", help="update PROJECT/.jsmhq/config.json")
    args = parser.parse_args()

    team = build_team(dbt=args.dbt)
    if not args.write:
        print(json.dumps({"team": team}, indent=2, ensure_ascii=False))
        return

    config_path = Path(args.write).expanduser() / ".jsmhq" / "config.json"
    if not config_path.exists():
        raise SystemExit(f"{config_path} not found. Run JSM HQ once in the project first.")
    shutil.copy(config_path, config_path.with_suffix(".json.bak"))
    config = json.loads(config_path.read_text(encoding="utf-8"))
    config["team"] = team
    config.setdefault("workflow", {}).setdefault("merge", {})["by"] = "human"
    config["workflow"].setdefault("review", {}).update({"enabled": True, "tool": "human"})
    config_path.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {config_path} (backup: {config_path.with_suffix('.json.bak').name}).")
    print("Restart the agents in HQ so they pick up the new roles.")


if __name__ == "__main__":
    main()
