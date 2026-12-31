---
title: "How my software factory works today"
keywords:
  - homelab
  - coding agents
  - software factory
  - Forgejo
  - Caddy
  - Authentik
  - Grafana
date: 2026-12-30
draft: true
description: "Two doors into the factory: a prompt from me, or a log line at 2am. Agents build on my own hardware, a reviewer gates every ship, and the apps report their own bugs back."
---

> **AI;DR:** I wrote the first draft, AI helped me edit and rewrite it, and I made the final pass.

My software factory has two doors in. One is a prompt from me. The other is a log line at 2am.

## The prompt door

Intake for a new app is a session. I describe what I want, an agent builds it in a repo on my box, commit by commit, and pushes to my own Forgejo. No SaaS git, no vendor in the loop.

The models run on hardware I own. A Qwen model on the gaming PC's 3090 Ti does most of the coding. A smaller box handles the fast jobs. When a task needs something heavier I bring in a cloud model on purpose, which is different from the pipeline depending on one.

Nothing ships without a reviewer agent. The builder writes the code and its own tests, then a second agent runs them and reads the diff. Only after that does a change reach my main branch. Same rule as the house: no device acts on one actor's word alone.

Deploy is boring, which is the point. Each app gets a compose stack on the homelab, one HP mini under a shelf. Caddy routes it as a name on my LAN, Authentik puts SSO in front. My CRM arrived that way. So did a reading app I built instead of paying for one, and a card game I wrote in a weekend session.

## The log door

The second door opened by itself. Every container on the box ships its logs to Loki, browsable in Grafana. A nightly job reads them and computes a signature per distinct error. Any error with five or more occurrences in a day opens an issue in a dedicated inbox repo. A repeat error comments on the existing issue instead of re-filing.

Five issues sit in that inbox right now. A Gmail token refresh returning 400. Missing AWS credentials. A pile of database auth failures. Wiki.js jobs requeuing. I typed none of them.

## The loop closes

Here is the part I did not plan. The AWS credentials ticket came from an app my agents built. So the factory now has a feedback edge that needs me in it: agents build an app, the app fails at night, the triage job files the ticket, and the queue waits for an agent to work it. My job shrank to writing the rules and reviewing what comes back.

That loop also taught me the one lesson worth posting about. Closing a duplicate ticket makes it respawn. The triage job matches against open issues, so a closed dupe looks like a fresh error the next night and reappears. The fix is to comment and leave duplicates open until the real fix merges. A queue that re-creates its own closed tickets every night is a queue nobody trusts after a week.

## What stays mine

The factory writes code, files tickets, and gates its own ships. It does not decide what is worth building, and it does not decide when something is done. Those two are still my desk's job. I write the rules it runs by. That part I keep.
