#!/usr/bin/env python3
"""Builds the JSM HQ "team" block from roles/*.md.

Prints JSON you can paste into a project's .jsmhq/config.json (replacing "team"),
or use --write <project> to update that file in place (a .bak copy is kept), or
--check <project> to list what differs from this repo (roles, skills, network access)
without changing anything.

Network access lives ONLY here. When a sandbox hits a blocked site, nobody clicks
"Allow" in HQ: Mauro proposes the domain (what for, which agent), Mauricio adds it
to the lists below, and --write applies it. --write also removes any "Allow" clicked
in HQ, because the template's lists replace the project's.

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
            "skills": ["lead-delegation", "coninsa-delivery", "qa-docs", "inkdrop-journal", "inkdrop-new-project"],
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


def check(project):
    """Lists how the project's HQ team differs from this repo. Changes nothing.

    Args:
        project (str): Path of the project.

    Returns:
        int: Number of differences found.
    """
    config_path = Path(project).expanduser() / ".jsmhq" / "config.json"
    if not config_path.exists():
        print(f"{config_path} not found.")
        return 1
    current = {a.get("id"): a for a in json.loads(config_path.read_text(encoding="utf-8")).get("team", [])}
    found = 0
    for agent in build_team():
        name = agent["id"]
        mine = current.get(name)
        if mine is None:
            print(f"  {name}: missing in HQ")
            found += 1
            continue
        have = (mine.get("sandbox") or {}).get("allow", [])
        want = agent["sandbox"]["allow"]
        for domain in sorted(set(have) - set(want)):
            hint = " (malformed: pasted as a link)" if "[" in domain or "(" in domain else ""
            print(f"  {name}: network ALLOW not in mauricio-agents: {domain}{hint}")
            found += 1
        for domain in sorted(set(want) - set(have)):
            print(f"  {name}: network allow missing in HQ: {domain}")
            found += 1
        if (mine.get("sandbox") or {}).get("deny", []) != agent["sandbox"]["deny"]:
            print(f"  {name}: network deny list differs")
            found += 1
        if sorted(mine.get("skills", [])) != sorted(agent["skills"]):
            print(f"  {name}: skills differ: HQ {mine.get('skills')} vs repo {agent['skills']}")
            found += 1
        if (mine.get("roleMd") or "").strip() != agent["roleMd"]:
            print(f"  {name}: role text differs from roles/{name}.md")
            found += 1
        if mine.get("mode") != agent["mode"]:
            print(f"  {name}: mode is {mine.get('mode')}, repo says {agent['mode']}")
            found += 1
    print(f"HQ team: {found} difference(s) from mauricio-agents."
          + (" Fix: python3 scripts/hq-team.py --write <project>" if found else ""))
    return found


def main():
    """Parses arguments and prints, checks or writes the team block."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", metavar="PROJECT", help="update PROJECT/.jsmhq/config.json")
    parser.add_argument("--check", metavar="PROJECT", help="list differences, change nothing")
    args = parser.parse_args()

    if args.check:
        raise SystemExit(1 if check(args.check) else 0)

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
