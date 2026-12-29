"""Scores the Manim scripts. Each one is rendered small, and after every step the boxes around text are measured."""
import json
import subprocess
import sys
from pathlib import Path

# Round 1 is in this folder. For the others, give the name of theirs, like: python benchmark/score_manim.py round-2
HERE = Path(__file__).parent / (sys.argv[1] if len(sys.argv) > 1 else "")

# "python benchmark/score_manim.py round-3 second" scores the second tries, in manim-second
SECOND = "-second" if len(sys.argv) > 2 and sys.argv[2] == "second" else ""

# Runs in its own process, so that one broken script can't affect another.
RUNNER = r'''
import importlib.util, json, sys
from manim import *
from manim.mobject.text.text_mobject import Text, MarkupText, Paragraph
from manim.mobject.text.tex_mobject import SingleStringMathTex

path, out = sys.argv[1:3]
row = {"runs": False, "offScreen": False, "overlap": False, "notes": []}
WORDS = (SingleStringMathTex, Text, MarkupText, Paragraph)

def words(mob, found):
    """The outermost pieces of text. What is inside one belongs to it."""
    if isinstance(mob, WORDS) or type(mob).__name__ in ("MathTex", "Tex", "Integer", "DecimalNumber"):
        # labels that belong to axes, braces and number lines are placed by Manim itself
        if mob.get_all_points().size and max(m.get_fill_opacity() + m.get_stroke_opacity() for m in mob.family_members_with_points()) > 0.05:
            found.append(mob)
        return
    for child in mob.submobjects:
        words(child, found)

def measure(scene, name):
    camera = getattr(scene.camera, "frame", None)
    if camera is not None and abs(camera.width - config.frame_width) > 0.05:
        return  # a close-up cuts things off on purpose
    if isinstance(scene, ThreeDScene):
        return
    found = []
    for mob in scene.mobjects:
        words(mob, found)
    W, H = config.frame_width / 2 + 0.01, config.frame_height / 2 + 0.01
    boxes = [(m, m.get_left()[0], m.get_right()[0], m.get_bottom()[1], m.get_top()[1]) for m in found]
    label = lambda m: repr(getattr(m, "text", getattr(m, "tex_string", type(m).__name__)))[:40]
    for m, l, r, b, t in boxes:
        if l < -W or r > W or b < -H or t > H:
            row["offScreen"] = True
            row["notes"].append(f"{name}: {label(m)} is off screen")
    for i, (m, l, r, b, t) in enumerate(boxes):
        for n, l2, r2, b2, t2 in boxes[i + 1:]:
            area = max(0, min(r, r2) - max(l, l2)) * max(0, min(t, t2) - max(b, b2))
            small = min((r - l) * (t - b), (r2 - l2) * (t2 - b2))
            if small > 0 and area > 0.02 * small:
                row["overlap"] = True
                row["notes"].append(f"{name}: {label(m)} and {label(n)} overlap")

try:
    spec = importlib.util.spec_from_file_location("script", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    step = [0]
    play, wait = Scene.play, Scene.wait
    def counted(self, *a, **k):
        play(self, *a, **k)
        step[0] += 1
        measure(self, f"step {step[0]}")
    Scene.play = counted
    with tempconfig({"quality": "low_quality", "frame_rate": 5, "disable_caching": True, "verbosity": "ERROR", "progress_bar": "none", "media_dir": sys.argv[3]}):
        module.Main().render()
    row["runs"] = True
except BaseException as e:
    row["notes"].insert(0, f"{type(e).__name__}: {str(e)[:300]}")
row["notes"] = list(dict.fromkeys(row["notes"]))[:6]
json.dump(row, open(out, "w"))
'''

def main():
    media = HERE / f"media{SECOND}"
    media.mkdir(exist_ok=True)
    results = []
    for item in json.loads((HERE / "topics.json").read_text()):
        path = HERE / f"manim{SECOND}" / f"{item['id']}.py"
        if not path.exists():
            continue
        out = media / f"{item['id']}.json"
        out.unlink(missing_ok=True)
        try:
            done = subprocess.run([sys.executable, "-c", RUNNER, str(path), str(out), str(media / item["id"])], capture_output=True, text=True, timeout=600)
            tail = done.stderr[-300:]
        except subprocess.TimeoutExpired:
            tail = "stopped after 10 minutes"
        row = json.loads(out.read_text()) if out.exists() else {"runs": False, "offScreen": False, "overlap": False, "notes": [tail]}
        row = {**item, **row}
        row["clean"] = row["runs"] and not row["offScreen"] and not row["overlap"]
        results.append(row)
        print(row["id"], "clean" if row["clean"] else row["notes"][:2], flush=True)
    (HERE / f"results-manim{SECOND}.json").write_text(json.dumps(results, indent=2) + "\n")
    count = lambda key: sum(r[key] for r in results)
    print(f"Manim, {len(results)} scripts: {count('runs')} run, {count('offScreen')} off screen, {count('overlap')} overlap, {count('clean')} clean")

if __name__ == "__main__":
    main()
