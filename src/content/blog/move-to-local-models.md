---
title: "I run everything local now"
keywords: 
    - local models
    - qwen4
    - mini pcs
    - strix halo
    - bosgame m5
    - strata
    - dietpi
    - privacy
    - qwen3.8-flash-next
date: 2026-12-28
description: Why I moved to local models only. Privacy is the main reason. Keeping up is the hard part, not the electricity cost. I run Qwen3.8-Flash-Next and a decider model on a Bosgame M5 with Strix Halo. An RTX 3090 Ti runs two Qwen models on Strata. A Framework 16 with a 5070 handles small models and speech-to-text.
image: /images/local-models-fleet.jpg
alt: "A dark diagram of three local AI machines: a mini PC labeled 128GB unified, a desktop tower with a 3090 Ti graphics card, and an open laptop labeled 5070."
imageWidth: 1200
imageHeight: 800
priority: 0.9
draft: false
---


It's time to move to local models only. There are several reasons why, but I think the main one is privacy and Anthropic's inability to serve the individual developers who built its market.

I've been a big advocate of local models for most of this year and some of last year as well because I've been running a lot of my smaller tasks and non-critical systems. I went all-in on local models in early August and started shifting away from Anthropic altogether. I still spin up a frontier model now and then to see what I'm missing, but for the most part all my work runs local.

## The setup posts

You can check out some of the blog posts I've done on setting up my machines to handle it: [I Replaced My Gaming PC with a 128GB Mini PC](/m5-strix-halo-local-llm-server/), [Strata on an RTX 3090 Ti](/strata-qwen3-8-flash-next-rtx-3090/), and [How I Run Local LLMs for Coding](/running-local-llms-for-coding/). I don't have a lot, but the stuff I do have, I do use quite a bit.

## Keeping up

I think the hardest part about doing something local is keeping up. And there is a small electricity cost, of course, but that is outweighed by the actual benefit you're getting. Even with the cost of hosting yourself, managing it yourself, and routing it yourself, there is still a little bit of tinkering you have to do from time to time. But I would say the majority of that has been figured out. You can set up a box in an hour or two, have auto security updates, and then expose the endpoint with an API key. I like [DietPi](https://dietpi.com/) for most of these systems I'm running, because it's simple to use and easy for an LLM to make changes to.

[Get new posts by email](#newsletterForm). No spam, unsubscribe any time.

## The hardware

There are a couple different pieces of hardware I would recommend. I've done some recent purchases that I would consider valuable, but I also have an older 3090 Ti, which is actually my main workhorse for Qwen4 models.

- [Bosgame M5 AI Mini Desktop](https://www.bosgamepc.com/products/bosgame-m5-ai-mini-desktop-ryzen-ai-max-395), Ryzen AI Max+ 395 processor, 96GB or 128GB unified memory, 2TB SSD
- Gaming PC with a 3090 Ti
- Laptop with a [5070](https://frame.work/products/laptop16-graphics-module-nvidia-geforce-rtx-5070)

## What each machine does

With these machines I do something different with every single one of them for different purposes. I want to explain that because I feel like you can get lost in having all this equipment and you don't know how to optimize it for your use cases. I want to go over the optimization use cases I've already done.

I use the Ryzen Strix Halo machine for one purpose: running [Qwen3.8-Flash-Next](https://huggingface.co/Qwen/Qwen3.8-Flash-Next). It's a good model, nearly a frontier model. I also have a decider model on there to help me auto-pick choices for me, like a System One model. I use a special [Gufo](https://github.com/gufo-org/gufo) engine to run both of these models.

With the 3090 Ti, I'm limited to 24GB only, so I run two Qwen models on the [Strata](https://github.com/Niko1221/Strata) engine. That allows me to get the most context, and it seems to work well. Those two work fine.

And then I have a [Framework 16](https://frame.work/laptop16) laptop with a 5070 in it, and that one is just for local development, small models, and speech-to-text. Nothing too big. The 5070 in a laptop only has 8GB of VRAM, so that's the ceiling for what fits on it.


## The benchmarks

Every model swap gets benchmarked on real prompts before it stays. These are from my December logs, each machine running the model it serves today:

<img src="/images/bench-fleet.svg" alt="Benchmark chart: generation speed, Gaming PC RTX 3090 Ti at 421 tokens per second versus Bosgame M5 Strix Halo at 60. Prompt read speed, 4,933 versus 1,790 tokens per second." width="900" height="364">

The 3090 Ti reads prompts about three times faster and generates several times faster, which is why Qwen4, my main coding model, lives on the card while the M5 handles Flash-Next agent traffic. Unified memory can't beat GDDR6 on bandwidth, no matter how much of it you have.

## Connecting the machines together

I access everything through local development using Claude Code / OpenCode / OpenChamber. I have Tailscale as part of my interconnection for all of these machines. This lets me work remotely from my phone or laptop and keeps the machines spread out wherever they're useful. I also use a central tool called [OmniRoute](https://github.com/diegosouzapw/OmniRoute) to proxy everything into one API, with some nice rules around it for distribution and caching.

## Trying new models

I'll be honest, it seems like something new comes out every day, so I'm always tweaking the model, the engine, or the config. My process is to swap the new one in for the existing setup, get it running, then benchmark it. If it's better, I'll use it for a few days and see how it holds up. If I don't like it, I switch back to the prior one. It's a fluid process right now, and I expect it to stay that way.