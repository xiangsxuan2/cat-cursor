using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

[System.Runtime.Versioning.SupportedOSPlatform("browser")]
public partial class Game
{
    static Perks perks;
    static bool SmallBox => Talent(Breed.Munchkin) || perks.SmallBox;

    [JSExport]
    public static void Activate()
    {
        if (state == 1) perks.Activate();
    }

    static readonly Style skin = new() { head = 1.25f };
    static Animator cat;
    static float x, y, vx, vy, elapsed;
    static int state;
    static int catching, catches;
    static float resting;
    const float Contact = .12f;
    static readonly (float x, float y)[] fish = [(78,415),(278,360),(64,196),(292,118),(185,259)];

    public static void Main() => Begin(0,1,string.Join(',',Enum.GetNames<Feature>()),"",0);

    static void Reset(int choice)
    {
        SetupMovement(choice);
        SetupKitchen();
        cat = new Animator { heading = -2.03f };
        elapsed = state = 0;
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
            else cat.play(On(Feature.Clock) && elapsed >= deadline ? Act.sleep : Act.fall);
        }
        cat.step(dt);
        if (catching >= 0 && cat.t >= Contact && (collected & (1<<catching))==0)
        {
            Collect(catching);
        }
        var frame = Rig.Build(cat.pose, skin, cat.heading + cat.spin, cat.eyes, -1, cat.time);
        var head = frame.u.headC;
        var forward = frame.u.headF;
        List<double> data = [x,y,elapsed,state,collected,RobotX,head.x,head.y,forward.x,forward.z,cat.pose.eyeOpen];
        foreach (var p in fish) { data.Add(p.x); data.Add(p.y); }
        // Click target and projected paw, then facial expression and animation timing.
        data.AddRange([catching,cat.t,frame.paw.x,frame.paw.y,cat.heading,(int)cat.eyes,cat.pose.mouth,Contact,cat.act == Act.sleep ? 1 : 0]);
        AddKitchen(data);
        AddRun(data);
        AddGuards(data);
        perks.WriteFrame(data);
        foreach (var p in frame.prims)
            data.AddRange([p.info.x,p.a.x,p.a.y,p.a.z,p.a.w,p.b.x,p.b.y,p.b.z,p.b.w]);
        return data.ToArray();
    }

    static void Play(float dt,float tx,float ty)
    {
        elapsed += dt;
        perks.Tick(dt, Distance(vx,vy));
        TickKitchen(dt);
        noise -= dt;
        bool pressed = tx >= 0;
        float blend = 1-Exp(-20*dt);
        float speed = MoveCat(tx,ty,dt,blend,pressed);
        Interact();
        TryMeow(speed);
        Patrol(dt);
        CheckExit();
        if (state!=1) return;
        if (speed>20 && (catching<0 || cat.t>=Contact))
        {
            float turn = Atan2(-vy,vx)-cat.heading;
            cat.heading += Atan2(Sin(turn),Cos(turn))*blend;
        }
        cat.gait = 1+speed/134;
        if (catching<0 && (cat.act is Act.roll or Act.purr or Act.meow or Act.bothPaws) && cat.t<.34f) return;
        if (sun && speed<16 && catching<0) cat.play(Act.sleep);
        else if (onRobot && !pressed && catching<0) cat.play(Act.sit);
        else if (wet && speed<16 && catching<0) cat.play(Act.leftPaw);
        else Animate(dt,speed);
    }

    static void Animate(float dt, float speed)
    {
        // Keep steering live throughout the swipe, including the follow-through.
        if (catching >= 0 && cat.t < Contact) return;
        for (int i=0; i<fish.Length; i++)
        {
            var p = fish[i];
            if (!CanTake(i) || !Near(p.x, p.y, perks.Reach)) continue;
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
