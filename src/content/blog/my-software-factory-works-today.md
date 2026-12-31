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
description: "Two ways in: a prompt from me, or a log line at 2am. Agents build on hardware I own, a reviewer gates every ship, and the apps report their own bugs back."
---

> **AI;DR:** I wrote the first draft, AI helped me edit and rewrite it, and I made the final pass.

TLDR; I built a small software factory on my own hardware. New ideas come in as a prompt. Bugs come in as a log line the apps file themselves. Nothing ships without a second agent reviewing it.

## New apps come in as a prompt

I describe what I want. An agent builds it in a repo on my box, commit by commit, then pushes to my own Forgejo. No SaaS git in the middle.

The models run on hardware I own. A Qwen model on my gaming PC's 3090 Ti does most of the coding. A smaller box handles the fast jobs. If a task needs something heavier I bring in a cloud model on purpose, but the pipeline doesn't depend on any one of them.

Nothing ships without a reviewer agent. The builder writes the code and its own tests. Then a second agent runs the tests and reads the diff. Only after that does a change reach my main branch. I set this rule up for the house years ago and it applies the same way here.

## Deploying is boring

Each app gets a compose stack on the homelab. Caddy routes it as a name on my LAN, and Authentik puts SSO in front. Twenty CRM arrived that way, behind SSO, deployed December 26. So did a reading app I built instead of paying for one.

Boring is the goal. There's no pipeline to babysit and no vendor portal to log into. The box either serves the app or the logs say why it isn't.

## Bugs come in as a log line

Every container on the box ships its logs to Loki, and I can browse them in Grafana. A nightly job reads them, computes a signature per distinct error, and keeps one issue per signature in a Forgejo inbox. A new error opens an issue. A repeat error comments on the existing one.

Five issues are sitting in that inbox right now and I typed none of them. A Gmail token refresh returning 400. Missing AWS credentials. A pile of database auth failures. Wiki.js jobs requeuing.

The first version of this triage code was mine and it broke twice. Forgejo's API always returns a null pull_request key, so my "skip pull requests" check skipped every issue and dedup silently did nothing. The signatures also kept millisecond fragments, so one error produced many tickets until I normalized them. Calibre-Web went from 8 tickets to 3 after that.

## The loop closed without me planning it

Here's the part that surprised me. The AWS credentials ticket came from an app my agents built. So an agent builds an app, the app fails at night, the triage job files the ticket, and the queue waits for an agent to work it. I write the rules and review what comes back. That's the whole job now.

The respawn bug taught me the lesson I keep repeating. Closing a duplicate ticket makes it come back. The triage job matches against open issues, so a closed duplicate looks like a fresh error the next night and reappears. Comment and leave duplicates open until the real fix merges. A queue that recreates its own closed tickets every night is a queue nobody trusts after a week.

## What stays mine

The factory writes code, files tickets, and gates its own ships. It doesn't decide what's worth building, and it doesn't decide when something is done. Those two are still my job.

A third talk on this is coming, the agentic one I promised in [the home automation post](/home-automation-overnight-success/). This factory is what I've got so far.
