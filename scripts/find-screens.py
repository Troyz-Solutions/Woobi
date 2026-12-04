import re

with open('index.html', encoding='utf-8') as f:
    text = f.read()

screen_ids = re.findall(r'id="(screen-[^"]+)"', text)
print("Found", len(screen_ids), "screen-* IDs:")
for s in screen_ids:
    print(" ", s)
