import os
import re
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for feed data to avoid rate limits and make loading instantaneous
feed_cache = {
    "data": None,
    "last_fetched": None
}

def clean_html_tags(html):
    """Convert HTML content into clean plain text for search indexing and Twitter pre-fill."""
    # Remove script and style tags
    text = re.sub(r'<(script|style).*?>.*?</\1>', ' ', html, flags=re.DOTALL | re.IGNORECASE)
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', ' ', text)
    # Replace multiple whitespace/newlines with a single space
    text = re.sub(r'\s+', ' ', text)
    # Decode common HTML entities
    text = (text.replace('&nbsp;', ' ')
                .replace('&amp;', '&')
                .replace('&lt;', '<')
                .replace('&gt;', '>')
                .replace('&quot;', '"')
                .replace('&#39;', "'")
                .replace('&mdash;', '—')
                .replace('&ndash;', '–'))
    return text.strip()

def parse_release_feed():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = root.findall('atom:entry', ns)
        parsed_updates = []
        
        for idx, entry in enumerate(entries):
            # The title of the entry in GCloud release feeds is typically the publication date, e.g. "June 16, 2026"
            date_str = entry.find('atom:title', ns).text.strip() if entry.find('atom:title', ns) is not None else "Unknown Date"
            updated_str = entry.find('atom:updated', ns).text.strip() if entry.find('atom:updated', ns) is not None else ""
            entry_id = entry.find('atom:id', ns).text.strip() if entry.find('atom:id', ns) is not None else f"id-{idx}"
            
            content_el = entry.find('atom:content', ns)
            content_html = content_el.text if content_el is not None else ""
            
            # Find all <h3> tags in the entry content to split different updates within the same day
            h3_pattern = re.compile(r'<h3[^>]*>(.*?)</h3>', re.IGNORECASE)
            matches = list(h3_pattern.finditer(content_html))
            
            if not matches:
                # Fallback if there are no <h3> tags
                clean_text = clean_html_tags(content_html)
                parsed_updates.append({
                    "id": f"{entry_id}-0",
                    "date": date_str,
                    "updated": updated_str,
                    "type": "General",
                    "html": content_html,
                    "text": clean_text
                })
                continue
                
            for i, match in enumerate(matches):
                update_type = match.group(1).strip()
                start_pos = match.end()
                # Content goes from end of this h3 to the start of the next h3 (or end of document)
                end_pos = matches[i+1].start() if i + 1 < len(matches) else len(content_html)
                
                update_html = content_html[start_pos:end_pos].strip()
                clean_text = clean_html_tags(update_html)
                
                parsed_updates.append({
                    "id": f"{entry_id}-{i}",
                    "date": date_str,
                    "updated": updated_str,
                    "type": update_type,
                    "html": update_html,
                    "text": clean_text
                })
                
        return parsed_updates
        
    except Exception as e:
        print(f"Error parsing feed: {e}")
        return None

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    # Attempt to fetch fresh data
    data = parse_release_feed()
    if data is not None:
        feed_cache["data"] = data
        return jsonify({
            "status": "success",
            "source": "fresh",
            "data": data
        })
    
    # Fallback to cache if request fails
    if feed_cache["data"] is not None:
        return jsonify({
            "status": "success",
            "source": "cache",
            "data": feed_cache["data"]
        })
        
    return jsonify({
        "status": "error",
        "message": "Failed to fetch release notes and no cached data is available."
    }), 500

if __name__ == '__main__':
    # Running locally
    app.run(host='127.0.0.1', port=5000, debug=True)
