using Heist;

[System.Runtime.Versioning.SupportedOSPlatform("browser")]
static class Regression
{
    static int checks;
    static void Check(bool ok,string message)
    {
        if (!ok) throw new InvalidOperationException(message);
        checks++;
    }

    static void CatAbilities()
    {
        // Order matches the picker. Check every modifier, including the unchanged ones.
        (float speed,float burden,float turn,float noise,float sight,float reach,float hide)[] expected =
        [
            (1,.65f,1,1,1,0,0), (1,1,1,1,.8f,0,0),
            (1.12f,1,1,1,1,0,0), (1,1,1.6f,1,1,0,0),
            (1,1,1,.65f,1,0,0), (1,1,1,1,1,11,0),
            (1,1,1,1,1,0,14), (1,1,1,1.5f,1,0,0)
        ];
        Check(Cats.Count==expected.Length,"cat count");
        for(int i=0;i<expected.Length;i++)
        {
            var c=Cats.ForChoice(i);
            Check((c.Speed,c.Burden,c.Response,c.Noise,c.Sight,c.Reach,c.Hide)==expected[i],
                $"modifiers for picker index {i}");
        }
        var combo=Cats.Compose([Ability.NewNoiseRadius(.65f),Ability.NewNoiseRadius(1.5f),
            Ability.NewExtraReach(11),Ability.NewExtraReach(3),Ability.NewExtraHide(5),
            Ability.NewMoveSpeed(1.12f),Ability.NewLoadPenalty(.65f)]);
        Check(combo.Noise==.65f*1.5f && combo.Reach==14 && combo.Hide==5,"stack factors and distances");
        Check(combo.MoveSpeed(new Bag(600,4))==296*1.12f*(1-.055f*4*.65f),"speed with load");
        Check(Cats.Compose([]).MoveSpeed(Bag.Empty)==296 && Cats.ForChoice(5).Reach==11,
            "composition leaves base and roster unchanged");
    }

    static void SightAndSound()
    {
        var crate=new Body(new(Art.Box,20,Cover:true,Shelter:true),new(155,200));
        Point2 guard=new(100,200), cat=new(210,200);
        Check(Vision.Sees(guard,0,140,cat,[]),"in fan");
        Check(!Vision.Sees(guard,MathF.PI,140,cat,[]),"behind owner");
        Check(!Vision.Sees(guard,0,140,cat,[crate]),"cover");
        Check(FloorPlan.Ray(guard,Point2.UnitX,140,[crate])==35,"fan clips to edge");
        Check(new Swipe(new Run()).Plan(new(194,200),null,[crate],0).Shelter==crate,"hide by box");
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
        var brain=new Guard(guard,cat,GuardSettings.Standard);
        Point2 noise=new(80,190), edge=new(126,200);
        Check(brain.Decide(.01f,guard,edge,noise)==GuardAction.Move && brain.Goal==edge,
            "vision wins and capture threshold is strict");
        Check(brain.Decide(.01f,edge,null,null)==GuardAction.Scan && brain.Mode==Watch.Search,
            "scan at last sighting");
        brain.Decide(2.4f,edge,null,null);
        Check(brain.Mode==Watch.Patrol && brain.Goal==cat,"search expires");
        brain.Decide(.01f,cat,null,null);
        Check(brain.Goal==guard,"reverse patrol");
        brain.Decide(.01f,cat,null,noise);
        brain.Decide(4,cat,null,null);
        Check(brain.Mode==Watch.Patrol && brain.Goal==guard,"resume interrupted patrol direction");
        ears.Emit(new(noise,80));
        ears.Emit(new(cat,190));
        Check(ears.Listen(guard)==cat,"select greatest positive sound margin");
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

    static void Pickup()
    {
        var run=new Run();
        run.Start();
        var swipe=new Swipe(run);
        Point2 cat=new(100,200);
        Body fish=new(new(Art.Fish,12,Value:100,Weight:1),new(139,200));
        Body other=new(fish.Spec,fish.Position);
        Body wall=new(new(Art.Box,5,Cover:true),new(120,200));
        Check(!swipe.Tick(.01f,cat,[fish,wall],0,true),"cover blocks pickup");
        Check(!swipe.Tick(.01f,new(89,200),[fish],0,true),"outside normal reach");
        Check(swipe.Tick(.01f,new(89,200),[fish],11,true),"extended reach inclusive");
        swipe.Tick(.12f,cat,[fish,wall],11,false);
        Check(!fish.Taken && swipe.Paw==null,"cover interrupts contact");
        Check(swipe.Tick(.01f,cat,[fish,other],0,true) && swipe.Paw==fish,"first at equal distance");
        swipe.Tick(.11f,cat,[fish,other],0,false);
        Check(!fish.Taken,"wait for contact");
        swipe.Tick(.011f,new(87,200),[fish,other],0,false);
        Check(run.Bag.Value==100 && fish.Taken && !other.Taken,"finish in-flight swipe at reach limit");
        Check(run.Bag.Speed(.65f)==1-.055f*.65f,"burden multiplier");
        Check(!swipe.Tick(.32f,cat,[fish,other],0,true),"swipe cooldown");
        Check(swipe.Tick(.01f,cat,[fish,other],0,true) && swipe.Paw==other,"next swipe");
        swipe.Tick(.12f,new(86,200),[other],0,false);
        Check(!other.Taken && swipe.Paw==null,"out of contact reach");
    }

    static void InteractionOrder()
    {
        Point2 cat=new(100,200);
        Body box=new(new(Art.Box,20,Shelter:true),new(143,200));
        Body closer=new(box.Spec,new(130,200));
        Body fish=new(new(Art.Fish,12,Value:100,Weight:1),new(130,200));
        Body gold=new(new(Art.Gold,16,Value:600,Weight:4),new(132,200));
        List<Body> props=[box,closer,fish,gold];
        var run=new Run();
        run.Start();
        var swipe=new Swipe(run);
        Check(swipe.Plan(cat,null,props,0).Shelter==box,"first eligible box at boundary");
        box.Broken=true;
        Check(swipe.Plan(cat,null,props,0).Shelter==closer,"skip broken shelter");
        Check(swipe.Plan(new(86,200),null,props,0).Shelter==null,"outside shelter");
        Check(swipe.Plan(new(86,200),null,props,1).Shelter==closer,"extended shelter boundary");
        var hidden=swipe.Plan(cat,null,props,0);
        Check(!hidden.Collecting,"shelter blocks new swipe");
        Check(swipe.Plan(cat,null,[fish],0).Collecting,"release without shelter");
        Check(!swipe.Plan(cat,new(124,200),props,0).Collecting,"laser threshold exclusive");
        var aimed=swipe.Plan(cat,new(123.99f,200),props,0);
        Check(aimed.Shelter==null && aimed.Collecting,"nearby laser leaves shelter and permits swipe");
        Check(swipe.Tick(.01f,cat,props,0,aimed.Collecting) && swipe.Paw==gold,"nearest edge wins over nearest center");
        swipe.Tick(.12f,cat,props,0,hidden.Collecting);
        Check(gold.Taken && run.Bag.Value==600,"disabling new swipes preserves contact");
        swipe.Tick(.34f,cat,props,0,hidden.Collecting);
        Check(swipe.Paw==null && swipe.Progress>.45f,"retain elapsed time until next collection");
        Check(swipe.Tick(.01f,cat,props,0,true) && swipe.Paw==fish,"skip taken food");
        swipe.Clear();
        Check(swipe.Paw==null && swipe.Progress==0,"settlement resets swipe");
    }

    static void Home()
    {
        var run=new Run();
        var swipe=new Swipe(run);
        Body gold=new(new(Art.Gold,16,Value:600,Weight:4),new(60,130));
        Check(Run.Safe(42) && !Run.Safe(42.01f),"nest radius");
        run.Decide(false);
        run.Resolve(false,true,true);
        Check(run.Phase==Phase.Ready,"ignore premature decisions and capture");
        Check(!run.TryTake(100,1),"no pickup before start");
        run.Start();
        Check(!run.TryTake(0,1) && run.Bag.Weight==0,"ignore non-food");
        run.Resolve(true,true,true);
        Check(run.Phase==Phase.Playing,"safe and empty");
        swipe.Take(gold);
        swipe.Take(gold);
        Check(run.Bag.Weight==4 && run.Bag.Value==600 && run.Bag.Speed(1)<1,"unique pickup");
        for(int i=0;i<20;i++) swipe.Take(new(gold.Spec,gold.Position));
        Check(run.Bag.Value==12600 && run.Bag.Speed(1)==.36f,"unlimited weight with floor");
        run.Resolve(true,true,true);
        Check(run.Deposit==12600 && run.Bag.Value==0 && run.Bag.Weight==0,"unload");
        run.Start();
        Check(run.Phase==Phase.Home && run.More,"home waits for decision");
        Check(!run.TryTake(100,1) && run.Bag.Value==0,"no pickup while choosing");
        run.Decide(true);
        Check(!run.More && run.Deposit==12600,"keep pending earnings after departure");
        run.Resolve(true,false,true);
        Check(run.Phase==Phase.Playing,"no empty second trip");
        swipe.Take(new(gold.Spec,gold.Position));
        run.Resolve(false,true,false);
        Check(run.Deposit==0 && run.Lost==13200 && run.Phase==Phase.Caught,"lose both trips");
        run.Start();
        run.Decide(true);
        Check(run.Phase==Phase.Caught && run.Bag.Value==0 && run.Bag.Weight==0,"capture is final");
        run=new();
        swipe=new(run);
        run.Start();
        swipe.Take(new(gold.Spec,gold.Position));
        run.Resolve(true,false,false);
        run.Decide(true);
        Check(run.Phase==Phase.Home && !run.More,"empty kitchen");
        run.Decide(false);
        run.Resolve(false,true,false);
        Check(run.Phase==Phase.Banked && run.Deposit==600,"banked");
    }

    static void Objectives()
    {
        foreach(var mode in new[]{Mode.Clear,Mode.Gold,Mode.Endless,Mode.Daily})
        {
            var run=new Run(mode,2);
            run.Start();
            run.TryTake(100,1);
            run.Resolve(true,false,true);
            run.Decide(false);
            Check(!run.CanBank && run.Phase==Phase.Home && run.More,"block premature bank "+mode);
            run.Decide(true);
            run.TryTake(600,4,true);
            run.Resolve(true,false,false);
            Check(run.CanBank && run.Deposit==700,"complete objective "+mode);
            run.Decide(false);
            Check(run.Phase==Phase.Banked,"bank objective "+mode);
        }
        var timed=new Run(Mode.Timed,1);
        timed.Advance(20,false);
        Check(timed.Seconds==60,"ready time excluded");
        timed.Start();
        timed.Advance(59,false);
        timed.TryTake(100,1);
        timed.Resolve(true,false,true);
        timed.Advance(3,false);
        Check(timed.Seconds==1 && timed.CanBank,"home pauses clock");
        timed.Decide(true);
        timed.Advance(1,false);
        Check(timed.Phase==Phase.TimedOut && timed.Lost==100,"timeout loses deposit");
        var stealth=new Run(Mode.Stealth,1);
        stealth.Start();
        stealth.Advance(.1f,false);
        Check(stealth.Phase==Phase.Playing,"noise alone is allowed");
        stealth.Advance(.1f,true);
        Check(stealth.Phase==Phase.Spotted,"stealth fails on sight");
        Check(new Run(Mode.Endless,200).Quota==600,"endless quota remains feasible");
        var gold=new Run(Mode.Gold,1);
        var swipe=new Swipe(gold);
        gold.Start();
        swipe.Take(new(new(Art.Salmon,13,Value:600,Weight:4),new(120,140)));
        gold.Resolve(true,false,true);
        Check(!gold.CanBank,"price alone cannot substitute for gold");
        gold.Decide(true);
        swipe.Take(Levels.Create(1).Props.Single(b=>b.Spec.Art==Art.Gold));
        gold.Resolve(true,false,true);
        Check(gold.CanBank,"one gold suffices with other food left");
        gold.Decide(true);
        gold.TryTake(100,1);
        gold.Resolve(true,false,true);
        Check(gold.CanBank,"gold persists across trips");
        var daily=new Run(Mode.Daily,1);
        daily.Start();
        daily.TryTake(500,2);
        daily.Resolve(true,false,true);
        Check(!daily.CanBank,"daily below target");
        daily.Decide(true);
        daily.TryTake(100,1);
        daily.Resolve(true,false,true);
        Check(daily.CanBank && daily.Deposit==600,"daily exact target across trips");
    }

    static void Layouts()
    {
        Check(Kitchens.Count==20,"ten kitchens and mirrors");
        Check(Kitchens.ForStage(21)==Kitchens.ForStage(1),"layout cycle");
        foreach(var difficulty in Enum.GetValues<Difficulty>())
        {
            var (items,guards)=Levels.Create(1,difficulty);
            var owner=guards.Single();
            var start=owner.Position;
            owner.Tick(.01f,start,true,139,items,new Hearing());
            float speed=difficulty switch { Difficulty.Easy=>45,Difficulty.Hard=>68,_=>54 };
            Check(MathF.Abs(owner.Position.X-start.X-.01f*speed)<.001f,"difficulty patrol speed");
        }
        for(int stage=1;stage<=Kitchens.Count;stage++)
        {
            var (props,owners)=Levels.Create(stage);
            var mirror=Kitchens.ForStage(stage+10);
            Check(props.Select((b,i)=>b.Position.X+mirror.Items[i].Position.X==360 &&
                b.Position.Y==mirror.Items[i].Position.Y && b.Spec.Art==mirror.Items[i].Kind).All(x=>x),"mirror positions");
            Check(owners.Select((o,i)=>o.Position.X+mirror.Routes[i].Start.X==360 &&
                o.Goal.X+mirror.Routes[i].Finish.X==360).All(x=>x),"mirror routes");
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
        CatAbilities();
        SightAndSound();
        LaserAndContacts();
        Pickup();
        InteractionOrder();
        Home();
        Objectives();
        Layouts();
        AdventureMapsTests.Run();
        HouseTests.Run();
        Console.WriteLine($"PASS: {checks} gameplay checks");
    }
}
