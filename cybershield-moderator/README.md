# CyberShield Moderation — Discord Bot + API

Turns your CyberShield model (LR + SVM + NB ensemble, prior-corrected scoring)
into a live product: an API you can sell access to, wired up first to a
Discord moderation bot since that's the fastest path to a paying user.

Status: **Real ensemble models loaded and active** (LR + SVM + NB ensemble with prior-corrected scoring in `api/models/`). Tested and verified end-to-end.

```
cybershield-moderator/
├── api/
│   ├── main.py            # FastAPI app — the moderation endpoint
│   ├── requirements.txt
│   └── models/            # <- put your trained .pkl files here (not created yet)
├── bot/
│   ├── bot.py              # Discord bot that calls the API
│   ├── requirements.txt
│   └── .env.example
└── README.md
```

## 1. Plug in your real model (10 min)

In your CyberShield project, save the trained artifacts:

```python
import joblib
joblib.dump(vectorizer, "tfidf_vectorizer.pkl")
joblib.dump(lr_model,   "lr_model.pkl")
joblib.dump(svm_model,  "svm_model.pkl")
joblib.dump(nb_model,   "nb_model.pkl")
```

Copy all four into `api/models/`. Restart the API — `main.py` auto-detects
the files and switches from placeholder mode to your real ensemble
(`predict_ensemble()` already implements the averaging; adjust the
prior-corrected weighting there if your scoring isn't a simple mean).

## 2. Run the API locally

```bash
cd api
pip install -r requirements.txt --break-system-packages
export MODERATION_API_KEY="pick-a-real-secret"
uvicorn main:app --reload --port 8000
```

Test it:
```bash
curl -X POST http://localhost:8000/moderate \
  -H "Content-Type: application/json" \
  -H "x-api-key: pick-a-real-secret" \
  -d '{"text": "you are so stupid nobody likes you"}'
```

## 3. Deploy the API (free tier is fine to start)

**Render.com** (easiest):
1. Push this repo to GitHub.
2. New → Web Service → connect the repo, root directory `api/`.
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variable `MODERATION_API_KEY` in the Render dashboard.
6. Deploy. You'll get a URL like `https://cybershield-api.onrender.com`.

(Railway.app works the same way if you prefer it.)

## 4. Run the Discord bot

1. Create a bot at https://discord.com/developers/applications → "Bot" tab →
   enable **Message Content Intent** → copy token.
2. `cd bot && pip install -r requirements.txt --break-system-packages`
3. Copy `.env.example` to `.env`, fill in your token, the deployed API URL,
   and the same `MODERATION_API_KEY` you set on the API.
4. Load env vars and run:
   ```bash
   export $(cat .env | xargs)
   python bot.py
   ```
5. Invite the bot to a test server (OAuth2 → bot scope → Manage Messages,
   Send Messages permissions). Create a `#mod-log` channel there.
6. Post a toxic test message in another channel — it should appear flagged
   in `#mod-log`. `AUTO_DELETE` is `False` by default so nothing gets
   removed until you trust the accuracy; flip it in `bot.py` once ready.

## 5. Get your first users (next 2-4 weeks)

- **List on Top.gg**: https://top.gg/bot/new — this is free distribution to
  people actively searching for moderation bots. Screenshot the mod-log
  embed for your listing.
- **Target small Discord communities first**: college/alumni servers, gaming
  clans, small creator communities — not huge servers where you'll be
  compared against Community Sift or established competitors.
- **Price**: start with a free tier (e.g. 500 messages/day) and a paid tier
  (₹500–1500/month) for higher volume or custom sensitivity. Don't build
  billing infrastructure yet — for your first 3-5 customers, just invoice
  manually or use a Razorpay payment link.
- **Case study**: once you have 3-5 servers running it, write up
  before/after moderation stats. That's your pitch to the next tier of
  customers (ed-tech platforms, small forums) and a strong addition to your
  resume/portfolio — a live product beats another Kaggle notebook.

## Notes on accuracy and liability

Automated moderation makes mistakes in both directions. Keep `AUTO_DELETE`
off until you've validated the model against real server traffic, and always
give server owners a way to review flagged messages rather than trusting
full automation from day one. This matters both for user trust and for your
credibility as this becomes a portfolio/business asset.
