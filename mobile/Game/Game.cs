using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

[System.Runtime.Versioning.SupportedOSPlatform("browser")]
public partial class Game
{
    static readonly Style skin = new() { head = 1.25f };
    static Animator cat;
    static float x, y, vx, vy, elapsed;
    static int collected, state;
    static readonly (float x, float y)[] fish = [(78,415),(278,360),(96,190),(292,118),(184,277)];

    public static void Main() => Reset();

    [JSExport]
    public static void Reset()
    {
        cat = new Animator { heading = -2.03f };
        x = 180; y = 489;
        vx = vy = elapsed = collected = state = 0;
    }

    // Logical playfield 360 x 560. Negative target means the finger was lifted.
    [JSExport]
    public static double[] Step(double seconds, double targetX, double targetY)
    {
        float dt = Math.Clamp((float)seconds, 0, .04f);
        if (state == 0 && targetX >= 0) state = 1;
        if (state == 1)
        {
            elapsed += dt;
            float dx = targetX < 0 ? 0 : (float)targetX - x;
            float dy = targetX < 0 ? 0 : (float)targetY - y;
            float gain = Min(10, 315 / Max(1, Sqrt(dx*dx + dy*dy)));
            float blend = 1 - Exp(-15*dt);
            vx += (dx*gain - vx)*blend;
            vy += (dy*gain - vy)*blend;
            x = Math.Clamp(x + vx*dt, 27, 333);
            y = Math.Clamp(y + vy*dt, 63, 535);
            float speed = Sqrt(vx*vx + vy*vy);
            if (speed > 20) {
                float turn = Atan2(-vy, vx) - cat.heading;
                cat.heading += Atan2(Sin(turn), Cos(turn))*blend;
            }
            cat.gait = 1 + speed/134;
            cat.play(speed > 125 ? Act.run : speed > 16 ? Act.walk : Act.idle);
            for (int i=0; i<fish.Length; i++)
                if (Near(fish[i].x, fish[i].y, 34)) collected |= 1 << i;
            if (Near(RobotX, 320, 35) || Near(360-RobotX, 168, 35) || elapsed >= 45)
                state = 3;
            else if (collected == (1<<fish.Length)-1 && Near(180, 496, 45))
                state = 2;
        }
        if (state >= 2) cat.play(state == 2 ? Act.purr : Act.fall);
        cat.step(dt);
        var frame = Rig.Build(cat.pose, skin, cat.heading, cat.eyes, -1, cat.time);
        var head = frame.u.headC;
        var forward = frame.u.headF;
        List<double> data = [x,y,elapsed,state,collected,RobotX,head.x,head.y,forward.x,forward.z,cat.pose.eyeOpen];
        foreach (var p in fish) { data.Add(p.x); data.Add(p.y); }
        foreach (var p in frame.prims)
            data.AddRange([p.info.x,p.a.x,p.a.y,p.a.z,p.a.w,p.b.x,p.b.y,p.b.z,p.b.w]);
        return data.ToArray();
    }

    static float RobotX => 180 + 134*Sin(elapsed*1.7f);
    static bool Near(float px,float py,float radius) =>
        (x-px)*(x-px)+(y-22-py)*(y-22-py) < radius*radius;
}
