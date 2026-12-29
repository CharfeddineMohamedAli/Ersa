import math

from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How sound travels through air", font_size=34).to_edge(UP, buff=0.3)
        self.play(Write(title))

        speaker = Rectangle(width=0.5, height=1.6, color=GREY, fill_opacity=1).move_to([-6.3, 0, 0])
        speaker_label = Text("Speaker", font_size=20).next_to(speaker, UP, buff=0.2)

        xs = [-5.5 + 0.5 * i for i in range(23)]
        dots = VGroup(*[Dot([x, 0, 0], radius=0.07, color=BLUE_B) for x in xs])
        t = ValueTracker(0)

        def update(group):
            tt = t.get_value()
            for dot, x in zip(group, xs):
                shift = 0.0
                if tt > 0 and x <= -5.5 + 2.5 * tt:
                    shift = 0.15 * math.sin(2 * math.pi * ((x + 5.5) / 2.5 - tt))
                dot.move_to([x + shift, 0, 0])

        dots.add_updater(update)

        self.play(FadeIn(speaker), FadeIn(speaker_label), FadeIn(dots))
        caption = Text("A speaker pushes on the air next to it", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Each molecule bumps the next, passing energy along", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.play(t.animate.set_value(2.0), run_time=2, rate_func=linear)

        self.play(FadeOut(caption))
        caption = Text("Molecules wiggle in place while the wave moves on", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.play(t.animate.set_value(4.0), run_time=3, rate_func=linear)

        self.play(FadeOut(caption))
        caption = Text("Sound reaches your ear as this moving pattern", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.play(t.animate.set_value(6.0), run_time=2, rate_func=linear)
        self.wait(1)
