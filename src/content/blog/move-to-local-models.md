---
title: "I replaced Anthropic with three machines under my desk"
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
image: /images/local-models-bench.jpg
alt: "December 2026 numbers. Tokens per second, one request, quiet box."
video: https://www.youtube.com/watch?v=ci08T5uKMRE
imageWidth: 1200
imageHeight: 549
priority: 0.9
draft: false
---

I replaced Anthropic with three machines under my desk. There are several reasons why, but I think the main one is privacy and Anthropic's inability to serve the individual developers who built its market.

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

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 348" width="760" height="348" role="img" aria-label="Local model throughput benchmarks: generation speed, Gaming PC RTX 3090 Ti at 421 versus Bosgame M5 Strix Halo at 60 tokens per second; prompt read speed, 4,933 versus 1,790 tokens per second" style="max-width:100%;height:auto;display:block;margin:1.5em 0">
<title>Local model throughput benchmarks</title>
<desc>Generation and prompt-read speed for the two local workhorses, tokens per second, December 2026 logs.</desc>
<defs><style>.sans { font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Inter, sans-serif; } .mono { font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }</style>
<linearGradient id="bgFleet" x1="0%" y1="0%" x2="100%" y2="100%">
<stop offset="0%" stop-color="#0b0d13"/><stop offset="100%" stop-color="#111622"/>
</linearGradient></defs>
<rect x="0" y="0" width="760" height="348" rx="18" fill="url(#bgFleet)"/>
<rect x="0.5" y="0.5" width="759" height="347" rx="17.5" fill="none" stroke="#ffffff" stroke-opacity="0.10"/>
<text x="28" y="44" class="sans" font-size="22" font-weight="700" fill="#f4f4f5">Generation speed</text>
<text x="732" y="42" text-anchor="end" class="mono" font-size="14" font-weight="600" fill="#94a3b8">tok/s · quiet box</text>
<text x="28" y="80" class="sans" font-size="17" font-weight="600" fill="#e2e8f0">Gaming PC · 3090 Ti</text>
<rect x="218" y="67" width="330" height="16" rx="8" fill="#1e2536"/>
<rect x="218" y="67" width="330" height="16" rx="8" fill="#22c55e"/>
<text x="638" y="80" text-anchor="end" class="mono" font-size="16.5" font-weight="700" fill="#f8fafc">421</text>
<text x="732" y="80" text-anchor="end" class="mono" font-size="13" font-weight="600" fill="#22c55e">Qwen4</text>
<text x="28" y="122" class="sans" font-size="17" font-weight="600" fill="#e2e8f0">Bosgame M5</text>
<rect x="218" y="109" width="330" height="16" rx="8" fill="#1e2536"/>
<rect x="218" y="109" width="47" height="16" rx="8" fill="#a855f7"/>
<text x="638" y="122" text-anchor="end" class="mono" font-size="16.5" font-weight="700" fill="#f8fafc">60</text>
<text x="732" y="122" text-anchor="end" class="mono" font-size="13" font-weight="600" fill="#a855f7">Flash-Next</text>
<line x1="28" y1="165" x2="732" y2="165" stroke="#64748b" stroke-opacity="0.25"/>
<text x="28" y="201" class="sans" font-size="22" font-weight="700" fill="#f4f4f5">Prompt read speed</text>
<text x="732" y="199" text-anchor="end" class="mono" font-size="14" font-weight="600" fill="#94a3b8">tok/s · prefill</text>
<text x="28" y="237" class="sans" font-size="17" font-weight="600" fill="#e2e8f0">Gaming PC · 3090 Ti</text>
<rect x="218" y="224" width="330" height="16" rx="8" fill="#1e2536"/>
<rect x="218" y="224" width="330" height="16" rx="8" fill="#22c55e"/>
<text x="638" y="237" text-anchor="end" class="mono" font-size="16.5" font-weight="700" fill="#f8fafc">4,933</text>
<text x="732" y="237" text-anchor="end" class="mono" font-size="13" font-weight="600" fill="#22c55e">8K prompt</text>
<text x="28" y="279" class="sans" font-size="17" font-weight="600" fill="#e2e8f0">Bosgame M5</text>
<rect x="218" y="266" width="330" height="16" rx="8" fill="#1e2536"/>
<rect x="218" y="266" width="120" height="16" rx="8" fill="#a855f7"/>
<text x="638" y="279" text-anchor="end" class="mono" font-size="16.5" font-weight="700" fill="#f8fafc">1,790</text>
<text x="732" y="279" text-anchor="end" class="mono" font-size="13" font-weight="600" fill="#a855f7">5K cached</text>
<text x="28" y="326" class="mono" font-size="12" fill="#64748b">Dec 2026 logs · Strata 0.2.37 vs Gufo 0.43 · MTP drafting on both</text>
</svg>

The 3090 Ti reads prompts about three times faster and generates several times faster, which is why Qwen4, my main coding model, lives on the card while the M5 handles Flash-Next agent traffic. Unified memory can't beat GDDR6 on bandwidth, no matter how much of it you have.

## Connecting the machines together

I access everything through local development using Claude Code / OpenCode / OpenChamber. I have Tailscale as part of my interconnection for all of these machines. This lets me work remotely from my phone or laptop and keeps the machines spread out wherever they're useful. I also use a central tool called [OmniRoute](https://github.com/diegosouzapw/OmniRoute) to proxy everything into one API, with some nice rules around it for distribution and caching.

## Trying new models

I'll be honest, it seems like something new comes out every day, so I'm always tweaking the model, the engine, or the config. My process is to swap the new one in for the existing setup, get it running, then benchmark it. If it's better, I'll use it for a few days and see how it holds up. If I don't like it, I switch back to the prior one. It's a fluid process right now, and I expect it to stay that way.