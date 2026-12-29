from manim import *


class Main(Scene):
    def construct(self):
        title = Text("A for loop repeats code for each item", font_size=36).to_edge(UP, buff=0.4)
        self.play(Write(title))

        # Step 1: the code, two lines
        code1 = Text('for fruit in ["apple", "pear", "fig"]:', font_size=30)
        code2 = Text("    print(fruit)", font_size=30)
        code = VGroup(code1, code2).arrange(DOWN, aligned_edge=LEFT, buff=0.25)
        code.move_to(UP * 1.9)
        self.play(FadeIn(code))
        self.wait(1)

        # Step 2: three boxes, one per item
        cells = []
        for name in ["apple", "pear", "fig"]:
            rect = Rectangle(width=2.6, height=1.0, color=BLUE)
            label = Text(name, font_size=28)
            label.move_to(rect.get_center())
            cells.append(VGroup(rect, label))
        row = VGroup(*cells).arrange(RIGHT, buff=0.6)
        row.move_to(DOWN * 1.2)
        self.play(LaggedStart(*[FadeIn(c) for c in cells], lag_ratio=0.3))
        self.wait(1)

        # Step 3: a pointer named "fruit" starts on the first box
        pointer = Arrow(start=UP * 0.7, end=ORIGIN, buff=0, color=YELLOW)
        pointer_label = Text("fruit", font_size=26, color=YELLOW).next_to(pointer, UP, buff=0.1)
        pointer_group = VGroup(pointer, pointer_label).next_to(cells[0], UP, buff=0.1)
        self.play(FadeIn(pointer_group))

        # Step 4: the loop visits each item in turn
        out = None
        for i, name in enumerate(["apple", "pear", "fig"]):
            if i > 0:
                self.play(pointer_group.animate.next_to(cells[i], UP, buff=0.1))
            new_out = Text("Output: " + name, font_size=30, color=GREEN).move_to(DOWN * 2.8)
            if out is not None:
                self.play(FadeOut(out))
            out = new_out
            self.play(FadeIn(out), Indicate(cells[i], color=YELLOW))
            self.wait(0.5)

        # Step 5: the loop ends after the last item
        self.play(FadeOut(out), FadeOut(pointer_group))
        done = Text("The loop stops after the last item.", font_size=30).move_to(DOWN * 2.8)
        self.play(FadeIn(done))
        self.wait(2)
