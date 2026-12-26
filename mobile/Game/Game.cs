#nullable enable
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
    public static void Decide(bool again) => kitchen.Exit.Decide(again);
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
    readonly Trait trait;
    readonly List<Owner> owners;
    readonly List<Body> props;
    readonly Hearing hearing=new();
    readonly Movement cat=new();
    readonly Carry bag=new();
    public readonly Extraction Exit=new();
    readonly Animator pose=new() { heading=-2.03f };
    static readonly Style skin=new() {head=1.25f};
    Body? shelter;
    readonly CatActing acting;
    float Range => 139*trait.Sight;

    public Kitchen(int choice,int stage)
    {
        acting=new(choice);
        trait=Trait.Cats[choice];
        (props,owners)=Levels.Create(stage);
    }

    public void Tick(float dt,Point2? target)
    {
        if (target.HasValue) Exit.Start();
        if (Exit.State==Phase.Playing)
        {
            hearing.Begin(dt);
            cat.Move(dt,target,296*trait.Speed*bag.Speed(trait.Burden),props,trait.Response);
            hearing.Contacts(cat.Position,props,trait.Sound*trait.Lure);
            shelter=target.HasValue ? null : Vision.Shelter(cat.Position,props,trait.Hide);
            bool safe=Extraction.Safe(cat.Position);
            bool caught=false;
            foreach(var owner in owners)
                caught |= owner.Tick(dt,cat.Position,safe || shelter!=null,Range,props,hearing);
            Exit.Resolve(safe,caught,bag,props.Exists(b=>b.Active && b.Spec.Value>0));
            if (Exit.State==Phase.Playing)
            {
                bool collecting=shelter==null && (target==null || Point2.Distance(target.Value,cat.Position)<24);
                int before=bag.Value;
                bool swipe=bag.Tick(dt,cat.Position,props,trait.Reach,collecting);
                acting.Update(dt,target,cat,props,owners,shelter,hearing.Triggered,bag.Value>before,bag);
                Animate(dt,swipe);
            }
        }
        else if (Exit.State==Phase.Ready) Rest(dt);

        if (Exit.State==Phase.Caught) pose.play(Act.fall);
        if (Exit.State==Phase.Home)
        {
            pose.heading=-PI/2;
            pose.play(Act.purr);
        }
        pose.step(dt);
    }

    void Animate(float dt,bool swipe)
    {
        if (!swipe && bag.Paw!=null) return;
        pose.turnRate=0;
        var speed=cat.Velocity.Length();
        if (speed>20)
        {
            float turn=Atan2(-cat.Velocity.Y,cat.Velocity.X)-pose.heading;
            pose.turnRate=20*Atan2(Sin(turn),Cos(turn));
            pose.heading+=pose.turnRate/20*(1-Exp(-20*dt));
        }
        pose.gait=(1+speed/134)*(trait.Hide>0?1.3f:1);
        if (swipe && bag.Paw is Body paw)
        {
            var delta=paw.Position-cat.Position;
            pose.heading=Atan2(-delta.Y,delta.X);
            pose.play(paw.Spec.Weight>=4 ? Act.bothPaws : Act.leftPaw,true);
            acting.Active();
        }
        else if (speed<16) Rest(dt);
        else
        {
            acting.Active();
            pose.play(speed>125 ? Act.run : Act.walk);
        }
    }

    void Rest(float dt)
    {
        pose.play(acting.Rest(dt));
        if (acting.FaceCamera)
            pose.heading+=M.wrapAngle(-PI/2-pose.heading)*(1-Exp(-6*dt));
    }

    // One adapter at each end of the WASM boundary. Variable sections carry counts.
    public double[] Frame()
    {
        var joints=acting.Draw(pose,bag,Exit.State,out float angle,out var eyes);
        var frame=Rig.Build(joints,skin,angle,eyes,-1,pose.time);
        var head=frame.u.headC;
        var forward=frame.u.headF;
        List<double> data=[
            (int)Exit.State, Exit.Deposit, Exit.Lost, Exit.More?1:0, bag.Value, bag.Weight,
            cat.Position.X,cat.Position.Y,Extraction.Safe(cat.Position)?1:0,
            hearing.Origin.X,hearing.Origin.Y,hearing.Remaining,
            head.x,head.y,forward.x,forward.z,joints.eyeOpen,(int)eyes,joints.mouth,
            pose.act==Act.sleep ? 1:0,bag.Progress,frame.paw.x,frame.paw.y,Carry.Contact,
            joints.headRoll,acting.Puff,acting.Pupil,acting.Tongue,acting.Spark,
            acting.Peek,acting.BoxTime,acting.ExitJump,acting.PawOverFace?1:0,
            props.Count
        ];
        foreach(var b in props)
            data.AddRange([(int)b.Spec.Art,b.Position.X,b.Position.Y,b.Radius,b.Spec.Value,b.Spec.Weight,
                b.Taken?1:0,b.Broken?1:0,b==shelter?1:0,b==bag.Paw?1:0]);
        data.Add(owners.Count);
        foreach(var owner in owners)
        {
            data.AddRange([owner.Position.X,owner.Position.Y,owner.Angle,(int)owner.Mode]);
            Vision.Fan(data,owner.Position,owner.Angle,Range,props);
        }
        foreach(var p in frame.prims)
            data.AddRange([p.info.x,p.a.x,p.a.y,p.a.z,p.a.w,p.b.x,p.b.y,p.b.z,p.b.w]);
        return data.ToArray();
    }
}
