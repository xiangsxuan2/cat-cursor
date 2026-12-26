using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

[System.Runtime.Versioning.SupportedOSPlatform("browser")]
public partial class Game
{
    static readonly Style skin = new() { head = 1.25f };
    static Animator cat;
    static float x, y, vx, vy, elapsed;
    static int collected, state;
    static int catching, catches;
    static float resting;
    const float Contact = .12f;
    static readonly (float x, float y)[] fish = [(78,415),(278,360),(96,190),(292,118),(184,277)];

    public static void Main() => Reset();

    [JSExport]
    public static void Reset()
    {
        cat = new Animator { heading = -2.03f };
        x = 180; y = 489;
        vx = vy = elapsed = collected = state = 0;
        catching = -1;
        catches = 0;
        resting = 0;
    }

    // Logical playfield 360 x 560. Negative target means the finger was lifted.
    [JSExport]
    public static double[] Step(double seconds, double targetX, double targetY)
    {
        float dt = Math.Clamp((float)seconds, 0, .04f);
        if (state == 0 && targetX >= 0) state = 1;
        if (state == 0) Rest(dt);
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
            if (speed > 20 && (catching < 0 || cat.t >= Contact)) {
                float turn = Atan2(-vy, vx) - cat.heading;
                cat.heading += Atan2(Sin(turn), Cos(turn))*blend;
            }
            cat.gait = 1 + speed/134;
            if (Near(RobotX, 320, 35) || Near(360-RobotX, 168, 35) || elapsed >= 45)
                state = 3;
            else if (collected == (1<<fish.Length)-1 && Near(180, 496, 45))
                state = 2;
            else
                Animate(dt, speed);
        }
        if (state >= 2)
        {
            catching = -1;
            if (state == 2)
            {
                cat.heading = -PI/2;
                if (cat.act != Act.meow && cat.act != Act.purr) cat.play(Act.meow);
                else if (cat.finished) cat.play(Act.purr, true);
            }
            else cat.play(elapsed >= 45 ? Act.sleep : Act.fall);
        }
        cat.step(dt);
        if (catching >= 0 && cat.t >= Contact) collected |= 1 << catching;
        var frame = Rig.Build(cat.pose, skin, cat.heading + cat.spin, cat.eyes, -1, cat.time);
        var head = frame.u.headC;
        var forward = frame.u.headF;
        List<double> data = [x,y,elapsed,state,collected,RobotX,head.x,head.y,forward.x,forward.z,cat.pose.eyeOpen];
        foreach (var p in fish) { data.Add(p.x); data.Add(p.y); }
        // Click target and projected paw, then facial expression and animation timing.
        data.AddRange([catching,cat.t,frame.paw.x,frame.paw.y,cat.heading,(int)cat.eyes,cat.pose.mouth,Contact,cat.act == Act.sleep ? 1 : 0]);
        foreach (var p in frame.prims)
            data.AddRange([p.info.x,p.a.x,p.a.y,p.a.z,p.a.w,p.b.x,p.b.y,p.b.z,p.b.w]);
        return data.ToArray();
    }

    static void Animate(float dt, float speed)
    {
        // Keep steering live throughout the swipe, including the follow-through.
        if (catching >= 0 && cat.t < Contact) return;
        for (int i=0; i<fish.Length; i++)
        {
            var p = fish[i];
            if ((collected & (1 << i)) != 0 || !Near(p.x, p.y, 34)) continue;
            catching = i;
            resting = 0;
            cat.heading = Atan2(y-22-p.y, p.x-x);
            catches++;
            cat.play(catches == fish.Length ? Act.bothPaws :
                catches % 2 == 1 ? Act.leftPaw : Act.rightPaw, true);
            return;
        }
        if (catching >= 0 && !cat.finished) return;
        catching = -1;
        if (speed <= 16) Rest(dt);
        else
        {
            resting = 0;
            cat.play(speed > 125 ? Act.run : Act.walk);
        }
    }

    static void Rest(float dt)
    {
        resting = (resting + dt) % 10;
        cat.play(resting switch {
            < 1.8f => Act.idle,
            < 3.1f => Act.stretch,
            < 6 => Act.sit,
            < 9 => Act.sleep,
            _ => Act.wake
        });
    }

    static float RobotX => 180 + 134*Sin(elapsed*1.7f);
    static bool Near(float px,float py,float radius) =>
        (x-px)*(x-px)+(y-22-py)*(y-22-py) < radius*radius;
}
