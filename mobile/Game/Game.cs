#nullable enable
using Heist;
using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

[System.Runtime.Versioning.SupportedOSPlatform("browser")]
public partial class Game
{
    static Kitchen kitchen = new(0,1);
    public static void Main() { }
    [JSExport]
    public static void Begin(int choice,int stage) => kitchen=new(choice,stage);
    [JSExport]
    public static int BeginChallenge(int choice,int stage,int mode,int difficulty,int day)
    {
        int layout=(Mode)mode==Mode.Daily ? day%Kitchens.Count+1 : stage;
        kitchen=new(choice,layout,(Mode)mode,(Difficulty)difficulty);
        return layout;
    }
    [JSExport]
    public static bool CanBank() => kitchen.Session.CanBank;
    [JSExport]
    public static int Quota() => kitchen.Session.Quota;
    [JSExport]
    public static double Seconds() => kitchen.Session.Seconds;
    [JSExport]
    public static void Decide(bool again) => kitchen.Session.Decide(again);
    [JSExport]
    public static double[] Step(double seconds,double targetX,double targetY)
    {
        Point2? aim = targetX<0 ? null : new((float)targetX,(float)targetY);
        float dt=Math.Clamp((float)seconds,0,.06f);
        int steps=Math.Max(1,(int)Ceiling(dt*90));
        for(int i=0;i<steps;i++) kitchen.Tick(dt/steps,aim);
        return kitchen.Frame();
    }
}

sealed class Kitchen
{
    readonly CatStats stats;
    readonly List<Owner> owners;
    readonly List<Body> props;
    readonly Hearing hearing=new();
    readonly Movement cat=new();
    readonly Swipe swipe;
    public readonly Run Session;
    readonly Animator pose=new() { heading=-2.03f };
    static readonly Style skin=new() {head=1.25f};
    Body? shelter;
    float resting;
    double elapsed;
    int chases, escapes;
    float unseen, celebration;
    bool AtNest => Run.Safe(Point2.Distance(cat.Position,FloorPlan.Nest));

    public Kitchen(int choice,int stage,Mode mode=Mode.Classic,Difficulty difficulty=Difficulty.Normal)
    {
        Session=new(mode,stage);
        swipe=new(Session);
        stats=Cats.ForChoice(choice);
        (props,owners)=Levels.Create(stage,difficulty);
    }

    public void Tick(float dt,Point2? target)
    {
        if (target.HasValue) Session.Start();
        if (Session.Phase==Phase.Playing)
        {
            hearing.Begin(dt);
            cat.Move(dt,target,stats.MoveSpeed(Session.Bag),props,stats.Response);
            hearing.Contacts(cat.Position,props,stats.Noise);
            var intent=swipe.Plan(cat.Position,target,props,stats.Hide);
            shelter=intent.Shelter;
            bool safe=AtNest;
            bool caught=false,seen=false;
            foreach(var owner in owners)
            {
                caught |= owner.Tick(dt,cat.Position,safe || shelter!=null,stats.SightRange,props,hearing);
                seen |= owner.Mode==Watch.Chase;
            }
            Session.Advance(dt,seen);
            Session.Resolve(safe,caught,props.Exists(b=>b.Active && b.Spec.Value>0));
            elapsed+=dt;
            // A crowd is one pursuit. Brief sight-line flicker isn't an escape.
            if (seen)
            {
                if (chases==escapes) chases++;
                unseen=0;
            }
            else if (chases>escapes && (safe || (unseen+=dt)>=.5f)) escapes++;
            if (Session.Phase==Phase.Playing)
            {
                bool started=swipe.Tick(dt,cat.Position,props,stats.Reach,intent.Collecting);
                Animate(dt,started);
            }
            else
            {
                swipe.Clear();
                swipe.Cargo.Clear();
                celebration=0;
            }
        }
        else if (Session.Phase==Phase.Ready) Rest(dt);

        if (Session.Phase is Phase.Caught or Phase.TimedOut or Phase.Spotted or Phase.Home)
        {
            celebration+=dt;
            bool rolling=Session.Phase==Phase.Home && celebration<2*PI/pose.rollSpeed;
            pose.heading=rolling ? -.25f : -PI/2;
            pose.play(rolling ? Act.roll : Session.Phase==Phase.Home ? Act.purr : Act.sit);
        }
        pose.step(dt);
    }

    void Animate(float dt,bool started)
    {
        if (!started && swipe.Paw!=null) return;
        var speed=cat.Velocity.Length();
        if (speed>20)
        {
            float turn=Atan2(-cat.Velocity.Y,cat.Velocity.X)-pose.heading;
            pose.heading+=Atan2(Sin(turn),Cos(turn))*(1-Exp(-20*dt));
        }
        pose.gait=1+speed/134;
        if (started && swipe.Paw is Body paw)
        {
            var delta=paw.Position-cat.Position;
            pose.heading=Atan2(-delta.Y,delta.X);
            pose.play(paw.Spec.Weight>=4 ? Act.bothPaws : Act.leftPaw,true);
            resting=0;
        }
        else if (speed<16) Rest(dt);
        else
        {
            resting=0;
            pose.play(speed>125 ? Act.run : Act.walk);
        }
    }

    void Rest(float dt)
    {
        resting=(resting+dt)%10;
        pose.play(resting switch {
            <1.8f=>Act.idle, <3.1f=>Act.stretch, <6=>Act.sit, <9=>Act.sleep, _=>Act.wake
        });
    }

    // One adapter at each end of the WASM boundary. Variable sections carry counts.
    public double[] Frame()
    {
        var frame=Rig.Build(pose.pose,skin,pose.heading+pose.spin,pose.eyes,-1,pose.time);
        var head=frame.u.headC;
        var forward=frame.u.headF;
        List<double> data=[
            (int)Session.Phase, Session.Deposit, Session.Lost, Session.More?1:0, Session.Bag.Value, Session.Bag.Weight,
            cat.Position.X,cat.Position.Y,AtNest?1:0,
            hearing.Origin.X,hearing.Origin.Y,hearing.Remaining,
            head.x,head.y,forward.x,forward.z,pose.pose.eyeOpen,(int)pose.eyes,pose.pose.mouth,
            pose.act==Act.sleep ? 1:0,swipe.Progress,frame.paw.x,frame.paw.y,Pickup.Contact,
            props.Count
        ];
        foreach(var b in props)
            data.AddRange([(int)b.Spec.Art,b.Position.X,b.Position.Y,b.Radius,b.Spec.Value,b.Spec.Weight,
                b.Taken?1:0,b.Broken?1:0,b==shelter?1:0,b==swipe.Paw?1:0]);
        data.Add(owners.Count);
        foreach(var owner in owners)
        {
            data.AddRange([owner.Position.X,owner.Position.Y,owner.Angle,(int)owner.Mode]);
            Vision.Fan(data,owner.Position,owner.Angle,stats.SightRange,props);
        }
        data.AddRange([elapsed,chases,escapes,swipe.Cargo.Count]);
        foreach(int price in swipe.Cargo) data.Add(price);
        foreach(var p in frame.prims)
            data.AddRange([p.info.x,p.a.x,p.a.y,p.a.z,p.a.w,p.b.x,p.b.y,p.b.z,p.b.w]);
        return data.ToArray();
    }
}
