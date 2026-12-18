# Agent Toolkit proof

This project was built with the **AWS Amplify skill** from the AWS Agent Toolkit,
as required by the Amplify Your Ideas hackathon.

- AWS CLI 2.44.1 (official installer) — `aws amplifygen3` included.
- Skill installed with:
  `aws agent-toolkit add-skill --skill-name aws-amplify --agent universal --region us-east-1`
  → `Installed aws-amplify (v3) to Universal (Codex, Devin, Gemini CLI, OpenCode, Windsurf) — ~/.agents/skills.`
- The skill's guidance was then followed to scaffold the app:
  `aws amplifygen3 local init --type fullstack --app inkpreview`
  (wrote `amplify.jsonc` with deploy + backend/auth blocks, installed the
  `@aws-amplifygen3/*` client SDKs) and
  `aws amplifygen3 local migration create --description "create designs table"`.
- Full command log: [`install-log.txt`](install-log.txt). No credentials appear in it.

Notes from the log: the first `add-skill` attempt failed with
"No supported AI coding agents found" until the universal skills folder
(`~/.agents/skills`) existed, and the CLI needed
`AWS_EC2_METADATA_DISABLED=true` in this sandbox so it would not probe the
instance metadata endpoint through the egress proxy.
