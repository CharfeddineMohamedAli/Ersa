"""Works out how a ball bounces, then writes an Ersa script that shows it.

Run it with: python balls.py > balls.scene
"""

GRAVITY = 9.8
KEEPS = 0.75  # how much of its speed the ball keeps after each bounce

height, speed, time, step = 4.0, 0.0, 0.0, 0.001
rows = []
while time < 4:
    if round(time / step) % 50 == 0:
        rows.append((round(time, 2), round(height, 3)))
    speed -= GRAVITY * step
    height += speed * step
    if height < 0:
        height, speed = 0.0, -speed * KEEPS
    time += step

print("data d")
print("  time, height")
for t, h in rows:
    print(f"  {t}, {h}")
print("end")
print("""
text q "A ball that falls from 4 metres" at top
graph g from d time height
point p on g at 0, red
show q
draw g
draw p
turn p into 3.95 for 4 linear
""")
