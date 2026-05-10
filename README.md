# 🛡️ CyberShield — AI-Powered Cyberbullying Detection

> **Detect Harmful Words Before They Hurt.**

CyberShield is a full-stack web application that uses Machine Learning to detect and prevent cyberbullying in real time. It analyzes text messages, estimates toxicity scores, and decides whether to **Allow**, **Warn**, or **Block** a message.

---

## ✨ Features

- 🤖 **Multiple AI Models** — Logistic Regression, SVM, Naïve Bayes, and BERT-ready
- 📊 **Model Comparison** — Automatically selects the best-performing model
- 🔐 **User Authentication** — Signup / Login with role-based access (User & Admin)
- 📝 **Detection History** — View all past predictions per user
- 📣 **Social Feed** — Analyze comments in a simulated social media feed
- 📋 **Reports** — Generate detailed toxicity reports
- 🛠️ **Admin Dashboard** — Monitor users, toxic messages, and platform activity

---

## 🗂️ Project Structure

```
CyberShield/
├── backend/              # FastAPI backend
│   ├── main.py           # API entry point
│   ├── database/         # JSON-based storage
│   ├── models/           # Trained ML models
│   ├── routes/           # API route handlers
│   ├── utils/            # Model service, security helpers
│   └── requirements.txt  # Python dependencies
├── frontend/             # HTML/CSS/JS frontend
│   ├── index.html        # Landing page
│   ├── login.html        # Login page
│   ├── signup.html       # Signup page
│   ├── detect.html       # Text detection page
│   ├── social.html       # Social feed analyzer
│   ├── history.html      # User history
│   ├── profile.html      # User profile
│   ├── report.html       # Reports page
│   ├── admin.html        # Admin dashboard
│   ├── css/              # Stylesheets
│   └── js/               # JavaScript modules
├── start.bat             # 🚀 One-click launcher (Windows)
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.9+
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/divyasharma0263/cybershield.git
cd cybershield
```

### 2. Install Backend Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 3. Run the Project

**Windows — Double-click `start.bat`** ✅

Or manually:
```bash
# Terminal 1 — Backend
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — Frontend
cd frontend
python -m http.server 3000
```

### 4. Open in Browser
| Page | URL |
|------|-----|
| 🏠 Home | http://localhost:3000/index.html |
| 🔍 Detect | http://localhost:3000/detect.html |
| 📣 Social Feed | http://localhost:3000/social.html |
| 📋 Reports | http://localhost:3000/report.html |
| 🛠️ Admin | http://localhost:3000/admin.html |
| ⚙️ API Docs | http://localhost:8000/docs |

---

## 🔑 Default Admin Login
| Field | Value |
|-------|-------|
| Email | `admin@cybershield.com` |
| Password | `admin123` |

---

## 🧠 How It Works

1. User submits a message via the frontend
2. Backend preprocesses the text and runs it through trained ML models
3. Toxicity score is calculated (0.0 – 1.0)
4. Decision is made:
   - **< 0.3** → ✅ Allow
   - **0.3 – 0.7** → ⚠️ Warn
   - **> 0.7** → 🚫 Block
5. Result is stored in history and shown to the user

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI (Python) |
| ML | scikit-learn, BERT (transformers) |
| Database | JSON-based / MongoDB-ready |
| Frontend | HTML5, CSS3, JavaScript |
| Server | Uvicorn (ASGI) |

---

## 📄 License
MIT License — free to use and modify.
