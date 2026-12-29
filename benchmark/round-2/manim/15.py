from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Speed and acceleration", font_size=34).to_edge(UP, buff=0.3)
        self.play(Write(title))

        track = Line([-6.5, -1.78, 0], [6.5, -1.78, 0], color=GREY)
        body = Rectangle(width=1.4, height=0.5, color=BLUE, fill_opacity=1).move_to([-5.0, -1.3, 0])
        wheel_a = Circle(radius=0.18, color=WHITE, fill_opacity=1).move_to([-5.45, -1.6, 0])
        wheel_b = Circle(radius=0.18, color=WHITE, fill_opacity=1).move_to([-4.55, -1.6, 0])
        car = VGroup(body, wheel_a, wheel_b)

        speed_label = Text("Speed:", font_size=30).move_to([-1.2, 2.4, 0])
        speed = DecimalNumber(0, num_decimal_places=1, font_size=30).next_to(speed_label, RIGHT, buff=0.2)
        self.play(FadeIn(track), FadeIn(car), FadeIn(speed_label), FadeIn(speed))

        caption = Text("Speed is the distance covered each second", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        speed.set_value(2.0)
        self.play(car.animate.shift([4.0, 0, 0]), run_time=2, rate_func=linear)

        self.play(FadeOut(caption))
        caption = Text("Acceleration: speed changes over time", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        speed.set_value(0.0)
        start_x = car.get_center()[0]
        car_y = car.get_center()[1]

        def accelerate(mob, alpha):
            mob.move_to([start_x + 5.0 * alpha ** 2, car_y, 0])
            speed.set_value(4.0 * alpha)

        self.play(UpdateFromAlphaFunc(car, accelerate), run_time=2.5, rate_func=linear)

        self.play(FadeOut(caption))
        caption = Text("Any change in speed or direction is acceleration", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.wait(2)
