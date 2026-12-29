from manim import *


class Main(Scene):
    def say(self, text):
        new = Text(text, font_size=26).to_edge(DOWN, buff=0.4)
        if self.caption is None:
            self.play(FadeIn(new))
        else:
            self.play(FadeOut(self.caption), FadeIn(new))
        self.caption = new

    def construct(self):
        self.caption = None
        title = Text("Why the Moon has phases", font_size=34).to_edge(UP, buff=0.3)
        self.play(Write(title))

        sun = Circle(radius=0.7, fill_color=YELLOW, fill_opacity=1, stroke_width=0).move_to(LEFT * 5.6)
        sun_label = Text("Sun", font_size=24).next_to(sun, DOWN, buff=0.2)

        earth = Circle(radius=0.6, fill_color=BLUE, fill_opacity=1, stroke_width=0)
        earth_label = Text("Earth", font_size=24).next_to(earth, DOWN, buff=0.15)

        orbit = Circle(radius=2.2, color=GREY, stroke_opacity=0.6)

        moon_dark = Circle(radius=0.4, fill_color=DARK_GREY, fill_opacity=1, stroke_width=0)
        moon_lit = Sector(
            outer_radius=0.4,
            start_angle=PI / 2,
            angle=PI,
            fill_color=WHITE,
            fill_opacity=1,
            stroke_width=0,
        )
        moon = VGroup(moon_dark, moon_lit).shift(LEFT * 2.2)

        new_lbl = Text("New", font_size=22).move_to(LEFT * 3.2)
        full_lbl = Text("Full", font_size=22).move_to(RIGHT * 3.2)
        quarter_top = Text("Quarter", font_size=22).move_to(UP * 2.9)
        quarter_bot = Text("Quarter", font_size=22).move_to(DOWN * 2.9)

        self.play(FadeIn(sun), FadeIn(sun_label), FadeIn(earth), FadeIn(earth_label))
        self.play(
            Create(orbit),
            FadeIn(moon),
            FadeIn(new_lbl),
            FadeIn(full_lbl),
            FadeIn(quarter_top),
            FadeIn(quarter_bot),
        )

        self.say("Sunlight comes from the left, so half of the Moon is always lit")
        self.wait(1)

        self.say("New moon: the lit side faces the Sun, the dark side faces us")
        self.play(MoveAlongPath(moon, Arc(radius=2.2, start_angle=PI, angle=PI / 2)), run_time=2)

        self.say("Quarter: we see half of the lit face")
        self.play(MoveAlongPath(moon, Arc(radius=2.2, start_angle=3 * PI / 2, angle=PI / 2)), run_time=2)

        self.say("Full: the whole lit face is turned toward us")
        self.play(MoveAlongPath(moon, Arc(radius=2.2, start_angle=0, angle=PI / 2)), run_time=2)

        self.say("Quarter again: half of the lit face is toward us")
        self.play(MoveAlongPath(moon, Arc(radius=2.2, start_angle=PI / 2, angle=PI / 2)), run_time=2)

        self.say("The cycle repeats about every 29.5 days")
        self.wait(2)
