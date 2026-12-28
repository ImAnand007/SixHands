# Checklist: SixHands

Checked on 25 December 2026. Update a line when it changes, and check the whole list before you publish.

9 done, 6 to do, 1 need you, 24 not needed.

## Tests and releases

| | Item | Status | Note |
|---|---|---|---|
| [ ] | CI/CD | To do | No git repository or automatic checks yet. |
| [x] | Unit tests | Done | The 11 checks in the portfolio (_source/tests/sixhands.mjs) cover it. |
| [x] | Smoke tests | Done | The same test opens the page. |
| [x] | Regression tests | Done | The portfolio checks and the [240 Hz playback check](#playback-check). |
| – | Dependency audit | Not needed | Uses no packages. |
| [ ] | Tested on several devices | To do | Checked at phone and desktop sizes, not on a real phone. |
| [ ] | Tested on slow networks | To do | Not measured. |
| – | Staging environment | Not needed | Runs only on your PC. Needed once it is online. |
| [ ] | Rollback plan for bad deploys | To do | No git history. The 24 December backup in _backup_2026-12-24 is the only way back. |

## Security

| | Item | Status | Note |
|---|---|---|---|
| – | Auth on every endpoint | Not needed | No accounts and no private endpoints. |
| [x] | Secrets kept out of the project | Done | Searched for key patterns and .env files on 25 December: none found. |
| – | Leaked keys rotated | Not needed | No leaked key was found. |
| – | Rate limiting | Not needed | No online endpoint. |
| – | Email auth (SPF, DKIM, DMARC) | Not needed | Sends no email. |

## Running it

| | Item | Status | Note |
|---|---|---|---|
| – | Logging | Not needed | No server to log. |
| [ ] | Error tracking | Needs you | Needs an account with an error tracking service, once it is online. |
| – | Alerting | Not needed | Nothing is running online. |
| – | Uptime monitoring | Not needed | Not online. |
| [x] | Performance monitoring | Done | Measured on a processor slowed 4 times: about 4 ms a frame, and no work while still. |
| – | Analytics | Not needed | Not online. |
| – | Spend caps and billing alerts | Not needed | Uses no paid service. |
| – | Database or data backup | Not needed | No database. |
| [x] | Restore actually tested | Done | The 24 December project backup was unpacked on 25 December: all 390 files across all projects came back. Work done after that date is not in it. |
| – | Caching | Not needed | Not online. |
| – | Custom domain and SSL | Not needed | Not online. |

## AI

| | Item | Status | Note |
|---|---|---|---|
| – | Evals | Not needed | No AI model. |
| – | Prompt injection tests | Not needed | No AI model. |
| – | Fallback when the model is down | Not needed | No AI model. |
| – | Token limits and context overflow | Not needed | No AI model. |

## Pages and people

| | Item | Status | Note |
|---|---|---|---|
| – | 404, 500, empty and loading states | Not needed | One page that loads nothing later. |
| [x] | Accessibility | Done | Reduced motion, keyboard and pause are supported. No screen reader check. |
| [ ] | SEO and AEO (sitemap, robots.txt, structured data) | To do | Only matters if it gets its own address. |
| [ ] | OG images and favicon | To do | No share image. |
| [x] | Optimised images | Done | Little to load. |
| – | Privacy policy and terms | Not needed | Collects and stores nothing. |
| – | Cookie consent | Not needed | Sets no cookies. |
| – | People can delete their account and data | Not needed | No accounts. |
| – | Password reset | Not needed | No accounts. |
| – | Email verification | Not needed | No accounts. |
| [x] | README | Done | README.md |

## Playback check

From the project folder, run `python -m http.server 8000 --bind 127.0.0.1` and open
[tests/playback.html](http://127.0.0.1:8000/tests/playback.html). Look for PASS.
The test simulates two seconds at 240 Hz in a 400 px tall window. Play should
scroll about 178 px, even though each step is less than half a pixel.
