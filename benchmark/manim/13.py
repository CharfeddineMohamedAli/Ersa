from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How a battery lights a bulb", font_size=32).to_edge(UP)
        self.play(FadeIn(title))

        # Step 1: battery, wire and bulb form a loop
        loop = Rectangle(width=8, height=3, color=GREY_B, stroke_width=6)
        battery = Rectangle(width=0.5, height=1.4, color=WHITE, fill_color=BLACK, fill_opacity=1).move_to(LEFT * 4)
        bulb = Circle(radius=0.5, color=WHITE, fill_color=BLACK, fill_opacity=1).move_to(UP * 1.5 + RIGHT * 2)
        bat_label = Text("Battery", font_size=24).next_to(battery, LEFT, buff=0.3)
        bulb_label = Text("Bulb", font_size=24).next_to(bulb, UP, buff=0.2)
        cap1 = Text("A battery, wire and bulb form a loop", font_size=26).to_edge(DOWN)
        self.play(
            Create(loop),
            FadeIn(battery),
            FadeIn(bulb),
            FadeIn(bat_label),
            FadeIn(bulb_label),
            FadeIn(cap1),
        )
        self.wait(0.5)

        # Step 2: the battery pushes charge around the loop
        t = ValueTracker(0)
        dots = VGroup(*[Dot(color=YELLOW, radius=0.09) for _ in range(4)])
        for i, d in enumerate(dots):
            d.add_updater(lambda m, i=i: m.move_to(loop.point_from_proportion((t.get_value() + i * 0.25) % 1)))

        cap2 = Text("The battery pushes charge around the loop", font_size=26).to_edge(DOWN)
        self.play(FadeOut(cap1))
        self.play(FadeIn(cap2), FadeIn(dots))
        self.play(t.animate.set_value(1), run_time=3, rate_func=linear)

        # Step 3: the bulb lights up while charge flows through it
        cap3 = Text("The bulb glows while charge flows through it", font_size=26).to_edge(DOWN)
        self.play(FadeOut(cap2))
        self.play(
            FadeIn(cap3),
            bulb.animate.set_fill(YELLOW, opacity=1),
            t.animate.set_value(2),
            run_time=3,
            rate_func=linear,
        )

        # Step 4: an open loop turns the light off
        for d in dots:
            d.clear_updaters()
        cap4 = Text("Open the loop and the light goes off", font_size=26).to_edge(DOWN)
        self.play(FadeOut(cap3))
        self.play(
            FadeIn(cap4),
            FadeOut(dots),
            bulb.animate.set_fill(BLACK, opacity=1),
        )
        self.wait(2)
