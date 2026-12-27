# Crease Master — Cricket Bat & Ball Game

A fast-paced HTML5 Canvas cricket bat-and-ball game with zero build dependencies.

## Features

- **3 Match Modes:** 2 Overs (Blitz), 5 Overs (Classic), and Endless
- **7 Delivery Types:** Fast Seam, Outswinger, Inswinger, Yorker, Bouncer, Off-Spin, and Leg-Spin
- **Shot Direction & Timing:** Pull/On-Side (`A` / `←`), Straight Drive (`Space` / Click), Cover/Off-Side (`D` / `→`), and Lofted shots (`W` / `Shift`)
- **Outfield Flight Tracking:** Top-down oval radar view showing 4s, 6s, and catches
- **Synthesized Audio:** Web Audio API bat crack, bounce thud, stumps clatter, and crowd roar (with mute toggle)
- **Local High Scores:** Persisted per mode in `localStorage`

## Deploy on Netlify

This repository is pre-configured with [`netlify.toml`](netlify.toml) for zero-build static hosting.

1. Go to [app.netlify.com](https://app.netlify.com/) and sign in.
2. Click **Add new site** → **Import an existing project**.
3. Choose **GitHub** and select **`Shaikhanis7/cricket_website`**.
4. Leave the build command empty and verify **Publish directory** is `.` (auto-detected from `netlify.toml`).
5. Click **Deploy site**.

Every future push to `main` will automatically redeploy the live site on Netlify.

## Run Locally

Open `index.html` directly in your browser, or serve the folder locally:

```bash
python3 -m http.server 8080
```
