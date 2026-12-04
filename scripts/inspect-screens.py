import re

with open('index.html', 'r', encoding='utf-8') as f:
    text = f.read()

# Find screens/views
screens = re.findall(r'<div[^>]+id="([^"]*(?:screen|view|page)[^"]*)"[^>]*class="([^"]*)"', text, re.IGNORECASE)
print("--- SCREENS ---")
for sid, sclass in screens:
    print(f"ID: {sid} | Class: {sclass}")

print("\n--- HEADERS & BACK BUTTONS ---")
headers = re.findall(r'<div[^>]+class="([^"]*header[^"]*)"', text, re.IGNORECASE)
for h in set(headers):
    print(f"Header class: {h}")

back_btns = re.findall(r'<button[^>]+class="([^"]*back[^"]*)"[^>]*>', text, re.IGNORECASE)
for b in set(back_btns):
    print(f"Back button: {b}")
