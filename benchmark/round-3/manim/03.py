from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Find the roots of x^2 - 5x + 6", font_size=34).to_edge(UP)
        self.play(Write(title))

        axes = Axes(x_range=[0, 6, 1], y_range=[-1, 7, 1], x_length=8, y_length=5.5)

        def f(x):
            return x ** 2 - 5 * x + 6

        curve = axes.plot(f, x_range=[0.5, 4.5], color=BLUE)
        self.play(Create(axes), run_time=1)
        self.play(Create(curve))

        hint = Text("Roots are where y = 0", font_size=30).move_to([0, -3.5, 0])
        self.play(FadeIn(hint))
        self.wait(1)

        t = ValueTracker(0.5)
        mover = always_redraw(lambda: Dot(axes.c2p(t.get_value(), f(t.get_value())), color=YELLOW))
        drop = always_redraw(
            lambda: Line(axes.c2p(t.get_value(), f(t.get_value())), axes.c2p(t.get_value(), 0),
                         color=YELLOW, stroke_width=2)
        )
        self.add(mover, drop)
        self.play(t.animate.set_value(4.5), run_time=5, rate_func=linear)
        self.play(FadeOut(mover), FadeOut(drop), FadeOut(hint))

        root1 = Dot(axes.c2p(2, 0), color=GREEN)
        root2 = Dot(axes.c2p(3, 0), color=GREEN)
        label1 = Text("x = 2", font_size=28, color=GREEN).next_to(root1, DOWN, buff=0.25)
        label2 = Text("x = 3", font_size=28, color=GREEN).next_to(root2, DOWN, buff=0.25)
        self.play(FadeIn(root1), FadeIn(root2), FadeIn(label1), FadeIn(label2))
        self.wait(0.5)

        factor = Text("Factor: (x - 2)(x - 3) = 0", font_size=30).move_to([0, -3.5, 0])
        self.play(Write(factor))
        self.wait(1.5)
        self.play(FadeOut(factor))

        reason = Text("A product is 0 if a factor is 0", font_size=28).move_to([0, -3.5, 0])
        self.play(FadeIn(reason))
        self.wait(1.5)
        self.play(FadeOut(reason))

        check = Text("Check: 2 + 3 = 5 and 2 x 3 = 6", font_size=30, color=YELLOW).move_to([0, -3.5, 0])
        self.play(FadeIn(check))
        self.wait(2)
