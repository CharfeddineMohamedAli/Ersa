from manim import *


def box(label, width=1.3):
    rect = Rectangle(width=width, height=0.8, color=BLUE, fill_color=BLUE, fill_opacity=0.6)
    text = Text(label, font_size=32).move_to(rect)
    return VGroup(rect, text)


def stack_slot(k):
    return LEFT * 3.5 + UP * (-1.6 + 0.95 * k)


def queue_slot(k):
    return RIGHT * (1.6 + 1.5 * k)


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
        left_title = Text("Stack: last in, first out", font_size=28).move_to(LEFT * 3.5 + UP * 2.8)
        right_title = Text("Queue: first in, first out", font_size=28).move_to(RIGHT * 3.5 + UP * 2.8)
        self.play(Write(left_title), Write(right_title))

        # Stack: push A, push B, pop
        self.say("Push A, then push B onto the top of the stack")
        a = box("A").move_to(stack_slot(0))
        b = box("B").move_to(stack_slot(1))
        self.play(FadeIn(a, shift=DOWN * 0.5))
        self.play(FadeIn(b, shift=DOWN * 0.5))
        self.say("Pop takes the top item off first: B leaves")
        self.play(FadeOut(b, shift=UP * 1.0))

        # Queue: enqueue A, enqueue B, dequeue
        self.say("Enqueue A, then enqueue B at the back of the line")
        qa = box("A").move_to(queue_slot(0))
        qb = box("B").move_to(queue_slot(1))
        self.play(FadeIn(qa))
        self.play(FadeIn(qb))
        self.say("Dequeue takes the front item: A leaves first")
        self.play(qa.animate.move_to(LEFT * 0.2))
        self.play(FadeOut(qa), qb.animate.move_to(queue_slot(0)))

        self.say("Stack: last in, first out. Queue: first in, first out.")
        self.wait(2)
