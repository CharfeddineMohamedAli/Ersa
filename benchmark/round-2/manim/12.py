from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How the heart pumps blood", font_size=34).to_edge(UP, buff=0.3)
        self.play(Write(title))

        right = Rectangle(width=2.6, height=1.2, color=BLUE, fill_opacity=1).move_to([-3.0, 0, 0])
        left = Rectangle(width=2.6, height=1.2, color=RED, fill_opacity=1).move_to([3.0, 0, 0])
        lungs = Rectangle(width=2.6, height=1.0, color=GREEN, fill_opacity=1).move_to([0, 2.4, 0])
        body = Rectangle(width=2.6, height=1.0, color=ORANGE, fill_opacity=1).move_to([0, -2.4, 0])
        labels = VGroup(
            Text("Right heart", font_size=22).move_to(right),
            Text("Left heart", font_size=22).move_to(left),
            Text("Lungs", font_size=22).move_to(lungs),
            Text("Body", font_size=22).move_to(body),
        )
        nodes = VGroup(right, left, lungs, body, labels)

        edges = VGroup(
            Arrow([-1.3, -2.2, 0], [-2.6, -0.6, 0], buff=0, color=BLUE, stroke_width=5),
            Arrow([-2.6, 0.6, 0], [-1.3, 2.0, 0], buff=0, color=BLUE, stroke_width=5),
            Arrow([1.3, 2.0, 0], [2.6, 0.6, 0], buff=0, color=RED, stroke_width=5),
            Arrow([2.6, -0.6, 0], [1.3, -2.2, 0], buff=0, color=RED, stroke_width=5),
        )
        self.play(FadeIn(nodes), Create(edges))

        caption = Text("Follow the blood around the loop", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))

        steps = [
            ("Blue blood returns from the body", [-1.3, -2.2, 0], [-2.6, -0.6, 0], BLUE),
            ("The right heart pumps it to the lungs", [-2.6, 0.6, 0], [-1.3, 2.0, 0], BLUE),
            ("Oxygen is added, and red blood goes to the left heart", [1.3, 2.0, 0], [2.6, 0.6, 0], RED),
            ("The left heart pumps it out to the body", [2.6, -0.6, 0], [1.3, -2.2, 0], RED),
        ]
        for text, start, end, color in steps:
            self.play(FadeOut(caption))
            caption = Text(text, font_size=26).to_edge(DOWN, buff=0.4)
            self.play(FadeIn(caption))
            dot = Dot(start, radius=0.14, color=color)
            self.play(FadeIn(dot, run_time=0.3))
            self.play(MoveAlongPath(dot, Line(start, end)), run_time=1.5)
            self.play(FadeOut(dot, run_time=0.3))

        self.wait(1)
