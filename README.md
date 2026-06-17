# BigQuery Release Explorer

A premium, interactive web application built with **Python Flask** and **plain vanilla HTML5, CSS3, and JavaScript**. This dashboard fetches the latest Google Cloud BigQuery Release Notes RSS/Atom feed, parses and structures the updates, allows full searching/filtering, and provides a custom Twitter/X sharing experience.

## Features

- **Daily Digest Splitting**: Extracts and splits individual release updates from daily digest blocks, classifying them by type (e.g., *Feature*, *Announcement*, *Deprecation*, *Issue*, *General*).
- **Responsive Dark Theme Dashboard**: A premium UI utilizing dark mode aesthetics, glow accents, and glassmorphic card layouts built from scratch with vanilla CSS.
- **Search & Filters**: Search across all updates instantly with client-side indexing and filter by specific update types using category pills.
- **Interactive Tweet Composer**: Click the share icon on any card to launch a custom modal to preview, edit, copy, and post the update on X (Twitter) with a pre-filled draft.
- **Visual Character Counter**: Features an SVG circular progress ring indicating the standard 280-character Twitter limit, with color indicators (blue for safe, orange for warning, and red for limit exceeded).
- **Caching & Fallbacks**: Cache-enabled endpoints to prevent rate limiting, ensuring instant load times.

---

## File Structure

```text
C:\Users\Sukrit\OneDrive\Documents\agy-cli-projects\
├── app.py                # Flask Backend & Feed Parser
├── README.md             # Project Guide
├── templates/
│   └── index.html        # Main Dashboard Layout
└── static/
    ├── css/
    │   └── style.css     # CSS Custom Properties, Animations, & Theme
    └── js/
        └── app.js        # Data Fetching, Filtering, & Modal Mechanics
```

---

## Installation & Running the App

### 1. Pre-requisites
Ensure you have **Python 3.10+** installed.

### 2. Install Dependencies
Run this command in your terminal to install Flask and requests:
```bash
pip install flask requests
```

### 3. Run the Application
Start the server by running:
```bash
python app.py
```

### 4. Access the Dashboard
Open your web browser and navigate to:
[http://127.0.0.1:5000/](http://127.0.0.1:5000/)
