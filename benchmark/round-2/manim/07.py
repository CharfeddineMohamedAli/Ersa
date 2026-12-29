import math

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
        title = Text("A logarithm asks: what exponent?", font_size=34).to_edge(UP, buff=0.3)
        self.play(Write(title))

        ax = Axes(
            x_range=[-1, 8, 1],
            y_range=[-1, 8, 1],
            x_length=5.5,
            y_length=5.5,
            tips=False,
        ).move_to(LEFT * 3 + UP * 0.1)

        eq1 = Text("2 to the power 3 = 8", font_size=28).move_to(RIGHT * 4 + UP * 1.0)
        eq2 = Text("log base 2 of 8 = 3", font_size=28).move_to(RIGHT * 4 + UP * 0.0)

        self.play(Create(ax))
        self.play(FadeIn(eq1))

        exp_curve = ax.plot(lambda x: 2 ** x, x_range=[-1, 3], color=BLUE)
        dot = Dot(exp_curve.get_start(), color=YELLOW)
        self.say("Start with 2 raised to a power")
        self.play(Create(exp_curve), FadeIn(dot))
        self.play(MoveAlongPath(dot, exp_curve), run_time=3)

        self.say("Input 3 gives output 8, so the exponent is 3")
        self.wait(1)

        log_curve = ax.plot(lambda x: math.log(x, 2), x_range=[0.5, 8], color=GREEN)
        diag = DashedVMobject(ax.plot(lambda x: x, x_range=[-1, 8], color=GREY))
        self.say("The logarithm runs the trip backwards")
        self.play(Create(diag), Create(log_curve))
        self.play(FadeIn(eq2))
        self.say("Mirror image across the diagonal: log base 2 of 8 is 3")
        self.wait(2)
