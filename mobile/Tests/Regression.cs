[System.Runtime.Versioning.SupportedOSPlatform("browser")]
static class Regression
{
    static int checks;
    static void Check(bool ok,string message)
    {
        if (!ok) throw new InvalidOperationException(message);
        checks++;
    }

    static void SightAndSound()
    {
        var crate=new Body(new(Art.Box,20,Cover:true,Shelter:true),new(155,200));
        Point2 guard=new(100,200), cat=new(210,200);
        Check(Vision.Sees(guard,0,140,cat,[]),"in fan");
        Check(!Vision.Sees(guard,MathF.PI,140,cat,[]),"behind owner");
        Check(!Vision.Sees(guard,0,140,cat,[crate]),"cover");
        Check(FloorPlan.Ray(guard,Point2.UnitX,140,[crate])==35,"fan clips to edge");
        Check(Vision.Shelter(new(194,200),[crate],0)==crate,"hide by box");
        Check(Vision.Sees(guard,0,140,new(180,250),[crate]),"visible beside cover");
        var owner=new Owner(guard,cat);
        var ears=new Hearing();
        owner.Tick(.01f,cat,false,140,[],ears);
        Check(owner.Mode==Watch.Chase,"visible chase");
        owner.Tick(.01f,new(20,230),false,140,[],ears);
        Check(owner.Mode==Watch.Search && owner.Goal==cat,"last seen only");
        ears.Emit(new(new(90,180),80));
        Check(ears.Listen(new(250,190))==null,"limited radius");
        owner.Tick(.01f,cat,true,140,[],ears);
        Check(owner.Mode==Watch.Investigate && owner.Goal==new Point2(90,180),"investigate");
        ears.Begin(.02f);
        Check(ears.Listen(guard)==null && ears.Remaining>0,"emit once");
        var close=new Owner(guard,cat);
        Check(!close.Tick(.01f,new(108,200),true,140,[],ears),"hidden immunity");
        Check(close.Tick(.01f,new(109,200),false,140,[],ears),"close capture");
    }

    static void LaserAndContacts()
    {
        var (props,owners)=Levels.Create(4);
        var cup=props.Single(p=>p.Spec.Art==Art.Cup && p.Position.X==130);
        var ears=new Hearing();
        ears.Contacts(cup.Position,props,1);
        Check(cup.Broken && props.Count(b=>b.Broken)==1,"single cup contact");
        var owner=owners[0];
        owner.Tick(.01f,cup.Position,false,139,props,ears);
        Check(owner.Mode==Watch.Investigate && owner.Goal==cup.Position,"cup draws owner");
        ears.Begin(.01f);
        ears.Contacts(cup.Position,props,1);
        Check(ears.Listen(cup.Position)==null,"no repeat break");

        var desk=new Body(new(Art.Table,38,Cover:true),new(200,240));
        var m=new Movement{Position=new(200,330)};
        for(int i=0;i<100;i++) m.Move(.01f,new(200,170),296,[desk]);
        Check(m.Position.Y>=292.9f && desk.Position.Y==240,"solid desk");
        var food=new Body(new(Art.Fish,12,Value:100,Weight:1),new(200,240));
        for(int i=0;i<30;i++) m.Move(.01f,new(200,150),296,[food]);
        Check(m.Position.Y<220 && food.Position.Y==240,"food stays in place");
        var stop=m.Position;
        m.Move(.01f,null,296,[food]);
        Check(m.Position==stop && m.Velocity==Point2.Zero,"release stops pursuit");
    }

    static void Home()
    {
        var bag=new Carry();
        var exit=new Extraction();
        Body gold=new(new(Art.Gold,16,Value:600,Weight:4),new(60,130));
        exit.Start();
        exit.Resolve(true,true,bag,true);
        Check(exit.State==Phase.Playing,"safe and empty");
        bag.Take(gold);
        bag.Take(gold);
        Check(bag.Weight==4 && bag.Value==600 && bag.Speed(1)<1,"unique pickup");
        for(int i=0;i<20;i++) bag.Take(new(gold.Spec,gold.Position));
        Check(bag.Value==12600 && bag.Speed(1)==.36f,"unlimited weight with floor");
        exit.Resolve(true,true,bag,true);
        Check(exit.Deposit==12600 && bag.Value==0 && bag.Weight==0,"unload");
        exit.Decide(true);
        exit.Resolve(true,false,bag,true);
        Check(exit.State==Phase.Playing,"no empty second trip");
        bag.Take(new(gold.Spec,gold.Position));
        exit.Resolve(false,true,bag,false);
        Check(exit.Deposit==0 && exit.Lost==13200 && exit.State==Phase.Caught,"lose both trips");
        exit=new();
        exit.Start();
        bag.Take(new(gold.Spec,gold.Position));
        exit.Resolve(true,false,bag,false);
        exit.Decide(true);
        Check(exit.State==Phase.Home && !exit.More,"empty kitchen");
        exit.Decide(false);
        exit.Resolve(false,true,bag,false);
        Check(exit.State==Phase.Banked && exit.Deposit==600,"banked");
    }

    static void Layouts()
    {
        for(int stage=1;stage<=20;stage++)
        {
            var (props,owners)=Levels.Create(stage);
            foreach(var b in props)
            {
                Check(FloorPlan.Clamp(b.Position,b.Radius)==b.Position,"in bounds");
                if (b.Spec.Cover)
                    foreach(var guard in owners)
                        Check(Point2.Distance(guard.Position,b.Position)>=b.Radius+13,"owner outside cover");
                foreach(var c in props.Where(c=>c!=b))
                    Check(Point2.Distance(b.Position,c.Position)>=b.Radius+c.Radius,$"overlap {stage} {b.Spec.Art} {c.Spec.Art}");
            }
            var ears=new Hearing();
            var cat=new Movement();
            for(int i=0;i<900;i++)
            {
                ears.Begin(.01f);
                ears.Contacts(cat.Position,props,1);
                foreach(var owner in owners)
                    Check(!owner.Tick(.01f,cat.Position,true,139,props,ears) && float.IsFinite(owner.Angle),"idle patrol");
            }
        }
    }
    public static void Main()
    {
        SightAndSound();
        LaserAndContacts();
        Home();
        Layouts();
        Console.WriteLine($"PASS: {checks} gameplay checks");
    }
}
