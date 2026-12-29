from manim import *


class Main(Scene):
    def construct(self):
        title = Text("What an atom is made of", font_size=34).to_edge(UP, buff=0.3)
        self.play(Write(title))

        protons = VGroup(
            Dot([0.25, 0.25, 0], radius=0.13, color=RED),
            Dot([-0.25, -0.25, 0], radius=0.13, color=RED),
            Dot([0, 0, 0], radius=0.13, color=RED),
        )
        neutrons = VGroup(
            Dot([-0.25, 0.25, 0], radius=0.13, color=GREY),
            Dot([0.25, -0.25, 0], radius=0.13, color=GREY),
        )
        nucleus = VGroup(protons, neutrons)

        caption = Text("At the center is a tiny, dense nucleus", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(nucleus), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Protons carry a positive charge", font_size=26, color=RED).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.play(Indicate(protons, color=RED))
        self.wait(0.5)

        self.play(FadeOut(caption))
        caption = Text("Neutrons carry no charge", font_size=26, color=GREY_B).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.play(Indicate(neutrons, color=GREY_B))
        self.wait(0.5)

        self.play(FadeOut(caption))
        caption = Text("Electrons are negative and move around the nucleus", font_size=26, color=BLUE).to_edge(DOWN, buff=0.4)
        inner_orbit = Circle(radius=1.6, color=GREY, stroke_width=2)
        outer_orbit = Circle(radius=2.6, color=GREY, stroke_width=2)
        e_inner = Dot([1.6, 0, 0], radius=0.1, color=BLUE)
        e_outer = Dot([-2.6, 0, 0], radius=0.1, color=BLUE)
        self.play(Create(inner_orbit), Create(outer_orbit), FadeIn(e_inner), FadeIn(e_outer))
        self.play(FadeIn(caption))
        self.play(
            Rotate(e_inner, angle=2 * PI, about_point=ORIGIN),
            Rotate(e_outer, angle=-2 * PI, about_point=ORIGIN),
            run_time=4,
            rate_func=linear,
        )

        self.play(FadeOut(caption))
        caption = Text("Most of an atom is empty space", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.wait(2)
