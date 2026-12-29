from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Mean vs median", font_size=36).to_edge(UP)
        self.play(FadeIn(title))

        # Number line for the values
        line = NumberLine(
            x_range=[0, 42, 6],
            length=12,
            include_numbers=True,
            font_size=24,
        ).shift(DOWN * 1.0)
        self.play(Create(line))

        values = [1, 2, 3, 4, 20]
        dots = VGroup(*[Dot(line.n2p(v), color=BLUE, radius=0.1) for v in values])
        cap1 = Text("Data: 1, 2, 3, 4, 20", font_size=28).to_edge(DOWN)
        self.play(FadeIn(dots), FadeIn(cap1))
        self.wait(0.5)

        def marker(value, text, color, height, side):
            x = line.n2p(value)
            arrow = Arrow(x + UP * height, x + UP * 0.15, buff=0, color=color, stroke_width=5)
            label = Text(text, font_size=26, color=color).next_to(arrow.get_start(), side, buff=0.15)
            return VGroup(arrow, label)

        # Step 2: the mean is 6
        cap2 = Text("Mean: (1+2+3+4+20) ÷ 5 = 6", font_size=26).to_edge(DOWN)
        mean_1 = marker(6, "Mean = 6", RED, 2.0, RIGHT)
        self.play(FadeOut(cap1), FadeIn(cap2))
        self.play(FadeIn(mean_1))
        self.wait(0.5)

        # Step 3: the median is 3
        cap3 = Text("Median: the middle value when sorted = 3", font_size=24).to_edge(DOWN)
        median = marker(3, "Median = 3", GREEN, 0.9, LEFT)
        self.play(FadeOut(cap2), FadeIn(cap3))
        self.play(FadeIn(median))
        self.wait(0.5)

        # Step 4: change 20 to 40, the mean moves and the median does not
        cap4 = Text("Change 20 to 40: mean rises, median stays 3", font_size=24).to_edge(DOWN)
        mean_2 = marker(10, "Mean = 10", RED, 2.0, RIGHT)
        self.play(FadeOut(cap3), FadeIn(cap4))
        self.play(dots[4].animate.move_to(line.n2p(40)), FadeOut(mean_1))
        self.play(FadeIn(mean_2))
        self.wait(2)
