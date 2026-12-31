"""Collect the licenses of the free code and lettering the app ships, which ask to travel with it.

Run after changing dependencies: python3 scripts/make_licenses.py
Bravura's license is kept in app/licenses/bravura.txt, because its shapes are copied into components/lesson/marks.ts.
"""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
MODULES = ROOT / "node_modules"
CODE = [
    "react", "react-dom", "scheduler", "next", "@swc/helpers",
    "@capacitor/core", "@capacitor/ios", "@capacitor/synapse", "@capacitor/filesystem", "@capacitor/haptics",
    "@capacitor/local-notifications", "@capacitor/preferences", "@capacitor/share", "@capacitor/splash-screen",
]


def text(folder: Path) -> str:
    for f in sorted(folder.iterdir()):
        if re.fullmatch(r"licen[sc]e(\.(md|txt))?", f.name, re.I):
            return f.read_text().strip()
    raise SystemExit(f"No license file in {folder}")


groups: dict[str, list[str]] = {}
for name in CODE:
    groups.setdefault(text(MODULES / name), []).append(name)
parts = [(", ".join(names), body) for body, names in groups.items()]
for i, (names, body) in enumerate(parts):
    if "@capacitor/filesystem" in names:
        parts[i] = (names + ", ion-ios-filesystem", body)
parts.append(("Apache Cordova, part of @capacitor/ios. Copyright The Apache Software Foundation", (ROOT / "app/licenses/apache-2.0.txt").read_text().strip()))
parts.append(("Archivo", text(MODULES / "@fontsource-variable/archivo")))
parts.append(("Bravura", (ROOT / "app/licenses/bravura.txt").read_text().strip()))
(ROOT / "app/licenses/all.txt").write_text("\n\n".join(f"== {t} ==\n\n{b}" for t, b in parts) + "\n")
print(len(parts), "licenses")
