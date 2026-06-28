"""
ULP Reference Client (Python)
Represents a game or external app sending its presence to the chat app.
Run with: python client.py
Requires zero external dependencies.
"""

import urllib.request
import urllib.error
import json
import time

PORT = 8989
URL = f"[http://127.0.0.1](http://127.0.0.1):{PORT}/presence"

def set_presence(state_message, details_message):
    payload = {
        "client_id": "python_test_app_001",
        "name": "Python Adventure",
        "state": state_message,
        "details": details_message,
        "timestamps": {
            "start": int(time.time() * 1000)
        },
        "assets": {
            "large_image": "[https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg](https://upload.wikimedia.org/wikipedia/commons/c/c3/Python-logo-notext.svg)",
            "large_text": "Python Scripting"
        },
        "party": {
            "current_size": 1,
            "max_size": 5
        }
    }

    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(URL, data=data, headers={'Content-Type': 'application/json'})

    try:
        urllib.request.urlopen(req)
        print(f"[Client] Successfully set presence to: '{details_message}'")
    except urllib.error.URLError as e:
        print(f"[Client] Could not connect to Chat App. Is it running? (Error: {e.reason})")

def clear_presence():
    req = urllib.request.Request(URL, method='DELETE')
    try:
        urllib.request.urlopen(req)
        print("[Client] Presence cleared.")
    except Exception:
        pass

if __name__ == "__main__":
    print("Starting ULP Game Client Simulator...")
    try:
        # Simulate a game changing states
        set_presence("In Main Menu", "Preparing for battle")
        time.sleep(5)
        
        set_presence("In a Match", "Score: 10 - 2")
        time.sleep(5)
        
    except KeyboardInterrupt:
        pass
    finally:
        # Always clear presence when the game closes
        clear_presence()
