#!/usr/bin/env python3
"""Fill prompts/project-worker.md for one project.

    python3 tools/make_worker_prompt.py --board URL --name "My Project" --slug my-project --where repo

--where is one of: repo (the session's repository is the project), hub (the
session's repository is the private hub), none (no repository). The filled
text is printed, ready to be the first message of the project's standing
worker session.
"""
import argparse
import pathlib
import re
import sys

BLOCKS = {"repo": "A", "hub": "B", "none": "C"}


def fill(template: str, board: str, name: str, slug: str, where: str) -> str:
    body = template.split("\n---\n", 1)[1].strip()
    if where not in BLOCKS:
        raise ValueError("where must be repo, hub or none")
    keep = BLOCKS[where]
    # Each block is one paragraph that starts "A. ", "B. " or "C. " at the start of a line.
    pattern = re.compile(r"^([ABC])\. (.*?)(?=\n\n)", re.M | re.S)
    kept = None

    def pick(match):
        nonlocal kept
        if match.group(1) == keep:
            kept = match.group(2)
            return "\0KEEP\0"
        return "\0DROP\0"

    body = pattern.sub(pick, body)
    if kept is None:
        raise ValueError("template has no block " + keep)
    body = re.sub(r"\0DROP\0\n\n", "", body)
    body = body.replace("\0KEEP\0", kept)
    if "\0" in body:
        raise ValueError("could not remove an unused block")
    body = body.replace("{{board_url}}", board).replace("{{project.name}}", name).replace("{{project.slug}}", slug)
    left = re.findall(r"\{\{[^}]*\}\}", body)
    if left:
        raise ValueError("unfilled fields: " + ", ".join(sorted(set(left))))
    return body + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--board", required=True, help="the board's claude.ai artifact address")
    ap.add_argument("--name", required=True, help="project display name")
    ap.add_argument("--slug", required=True, help="project slug, as on the board")
    ap.add_argument("--where", required=True, choices=sorted(BLOCKS), help="where the project's files are")
    ap.add_argument("--template", default=str(pathlib.Path(__file__).resolve().parent.parent / "prompts" / "project-worker.md"))
    args = ap.parse_args(argv)
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", args.slug):
        ap.error("slug must be lowercase letters, digits and single hyphens")
    if not args.board.startswith("https://claude.ai/"):
        ap.error("board must be a https://claude.ai/ artifact address")
    text = fill(pathlib.Path(args.template).read_text(encoding="utf-8"), args.board, args.name, args.slug, args.where)
    sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
