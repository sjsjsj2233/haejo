from pathlib import Path

p = Path(r"d:\mobile-app\www\index.html")
lines = p.read_text(encoding="utf-8").splitlines()

for i, l in enumerate(lines, 1):
    if 450 <= i <= 575 or 680 <= i <= 740 or 860 <= i <= 940:
        print(f"{i:5}: {l}")
