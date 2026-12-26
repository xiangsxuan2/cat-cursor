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
    static readonly (float x, float y)[] fish = [(78,415),(278,360),(64,196),(292,118),(185,259)];

    public static void Main() => Reset(0);

    [JSExport]
    public static void Reset(int choice)
    {
        SetupKitchen(choice);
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
        if (state == 1) Play(dt,(float)targetX,(float)targetY);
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
        if (catching >= 0 && cat.t >= Contact && (collected & (1<<catching))==0)
        {
            collected |= 1<<catching;
            int price = Price(catching);
            value += price;
            weight += Weight(catching);
        }
        return RenderFrame();
    }

    [JSExport]
    public static double[] RampagePose(double seconds, double px, double py, double heading, double speed, int swipe)
    {
        float dt = (float)seconds;
        x = (float)px;
        y = (float)py + 22;
        float turn = (float)heading - cat.heading;
        cat.heading += Atan2(Sin(turn), Cos(turn)) * Min(1, 22 * dt);
        cat.gait = 1 + (float)speed / 134;
        if (swipe < 0) cat.play(Act.fall);
        else if (swipe > 0)
        {
            resting = 0;
            cat.play(swipe == 1 ? Act.leftPaw : swipe == 2 ? Act.rightPaw : Act.bothPaws, true);
        }
        else if (cat.act is not (Act.leftPaw or Act.rightPaw or Act.bothPaws) || cat.t > .25f)
        {
            if (speed < 16) Rest(dt);
            else cat.play(speed > 125 ? Act.run : Act.walk);
        }
        cat.step(dt);
        return RenderFrame();
    }

    static double[] RenderFrame()
    {
        var frame = Rig.Build(cat.pose, skin, cat.heading + cat.spin, cat.eyes, -1, cat.time);
        var head = frame.u.headC;
        var forward = frame.u.headF;
        List<double> data = [x,y,elapsed,state,collected,RobotX,head.x,head.y,forward.x,forward.z,cat.pose.eyeOpen];
        foreach (var p in fish) { data.Add(p.x); data.Add(p.y); }
        // Click target and projected paw, then facial expression and animation timing.
        data.AddRange([catching,cat.t,frame.paw.x,frame.paw.y,cat.heading,(int)cat.eyes,cat.pose.mouth,Contact,cat.act == Act.sleep ? 1 : 0]);
        AddKitchen(data);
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
            if ((collected & (1 << i)) != 0 || weight + Weight(i) > Capacity || !Near(p.x, p.y, 34)) continue;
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
