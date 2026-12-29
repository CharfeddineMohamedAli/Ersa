from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How a lens focuses light", font_size=40).to_edge(UP, buff=0.4)
        self.play(Write(title))
        self.wait(0.5)

        # Converging (convex) lens at x = 0, with its focal point at x = 3
        lens = Ellipse(width=0.5, height=4.2, color=BLUE, fill_color=BLUE, fill_opacity=0.25)
        lens.move_to(ORIGIN)
        lens_label = Text("Convex lens", font_size=24).move_to([0, -2.6, 0])
        axis = DashedLine([-6.4, 0, 0], [5.2, 0, 0], color=GREY_B, stroke_width=2)
        self.play(FadeIn(lens), FadeIn(lens_label), Create(axis))
        self.wait(0.5)

        hs = [1.6, 0.8, 0.0, -0.8, -1.6]
        incoming = VGroup(*[
            Line([-6.0, h, 0], [0.0, h, 0], color=YELLOW, stroke_width=4)
            for h in hs
        ])
        caption1 = Text("Parallel light rays travel toward the lens.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(
            LaggedStart(*[Create(l) for l in incoming], lag_ratio=0.2),
            FadeIn(caption1),
            run_time=2.5,
        )
        self.wait(1)

        # Each ray bends at the lens and heads through the focal point (x = 3, y = 0)
        self.play(FadeOut(caption1))
        outgoing = VGroup(*[
            Line([0.0, h, 0], [4.6, h * (1 - 4.6 / 3.0), 0], color=YELLOW, stroke_width=4)
            for h in hs
        ])
        caption2 = Text("The lens bends each ray toward the axis.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(
            LaggedStart(*[Create(l) for l in outgoing], lag_ratio=0.2),
            FadeIn(caption2),
            run_time=3,
        )
        self.wait(1)

        self.play(FadeOut(caption2))
        focus = Dot([3.0, 0, 0], color=RED, radius=0.08)
        focus_label = Text("Focal point", font_size=26).move_to([3.0, -0.95, 0])
        self.play(FadeIn(focus), FadeIn(focus_label))
        caption3 = Text("Parallel rays meet at the focal point.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(caption3))
        self.wait(2.5)
        self.play(*[FadeOut(m) for m in self.mobjects])
        self.wait(0.5)
