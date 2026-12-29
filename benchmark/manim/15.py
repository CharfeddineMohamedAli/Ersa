from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Chance of a total of 7 with two dice", font_size=30).to_edge(UP)
        self.play(FadeIn(title))

        # Step 1: build the 36 outcomes as a grid
        squares = []
        labels = []
        hits = []
        for row in range(6):
            for col in range(6):
                d1 = col + 1
                d2 = row + 1
                total = d1 + d2
                x = -2.0 + col * 0.8
                y = 1.8 - row * 0.8
                sq = Square(side_length=0.76, color=GREY_B).move_to(RIGHT * x + UP * y)
                lab = Text(str(total), font_size=22).move_to(sq.get_center())
                squares.append(sq)
                labels.append(lab)
                if total == 7:
                    hits.append(sq)

        cap1 = Text("Each cell is one pair of dice rolls", font_size=26).to_edge(DOWN)
        self.play(FadeIn(cap1))
        self.play(*[Create(s) for s in squares], run_time=1.5)
        self.play(*[FadeIn(l) for l in labels])
        self.wait(0.5)

        # Step 2: highlight the cells where the total is 7
        cap2 = Text("Highlight the cells where the total is 7", font_size=26).to_edge(DOWN)
        self.play(FadeOut(cap1), FadeIn(cap2))
        self.play(*[s.animate.set_fill(YELLOW, opacity=0.8) for s in hits])
        self.wait(0.5)

        # Step 3: the probability
        cap3 = Text("6 of 36 outcomes total 7, so 6/36 = 1/6", font_size=26).to_edge(DOWN)
        self.play(FadeOut(cap2), FadeIn(cap3))
        self.wait(2)
