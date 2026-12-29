from manim import *

R = 2.8


def note(text):
    return Text(text, font_size=26).move_to([0, -3.4, 0])


def make_earth():
    # The axis keeps the same direction all year. Its north end is tilted
    # 23.4 degrees from vertical, toward the Sun in June.
    body = Circle(radius=0.35, color=BLUE, fill_opacity=1)
    axis = Line([-0.238, 0.551, 0], [0.238, -0.551, 0], color=WHITE)
    north = Dot([-0.238, 0.551, 0], radius=0.08, color=RED)
    south = Dot([0.238, -0.551, 0], radius=0.08, color=WHITE)
    return VGroup(body, axis, north, south)


class Main(Scene):
    def construct(self):
        title = Text("Why we have seasons", font_size=40).move_to([0, 3.4, 0])
        self.play(Write(title))

        sun = Circle(radius=0.5, color=YELLOW, fill_opacity=1)
        sun_label = Text("Sun", font_size=22).move_to([0, -0.85, 0])
        orbit = Circle(radius=R, color=GRAY)
        self.play(Create(orbit), FadeIn(sun), FadeIn(sun_label))

        earth = make_earth().move_to([R, 0, 0])
        self.play(FadeIn(earth))

        cap = note("In June the north tilts toward the Sun")
        self.play(Write(cap))
        self.wait(1)

        self.play(FadeOut(cap))
        cap = note("Northern summer: direct sun, longer days")
        self.play(FadeIn(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Six months later, the north tilts away")
        path = Arc(radius=R, start_angle=0, angle=PI, arc_center=ORIGIN)
        self.play(FadeIn(cap), MoveAlongPath(earth, path), run_time=4)
        self.wait(1)

        self.play(FadeOut(cap))
        cap = note("Northern winter: low, slanted sunlight")
        self.play(FadeIn(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Seasons come from the tilt, not distance")
        self.play(FadeIn(cap))
        self.wait(2)
