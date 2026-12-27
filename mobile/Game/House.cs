#nullable enable
using Heist;

sealed class Room((List<Body> Props, List<Owner> Owners) layout)
{
    public readonly List<Body> Props=layout.Props;
    public readonly List<Owner> Owners=layout.Owners;
    public readonly Hearing Hearing=new();
    public bool Escaped, Charmed, Visited;
    public int Cache;
}

// Same order as the cat picker. Adventure talents add new interactions on top
// of the stat modifiers shared with the classic modes.
enum Breed { Orange, Black, Tabby, Cow, Ragdoll, Calico, Munchkin, Siamese }

// One simulation clock and inventory for the entire heist. A room change only
// moves the cat and camera; the other rooms keep their guards and moving props.
sealed class House
{
    readonly Room[] rooms;
    public readonly Body Prize;
    public readonly bool QuickPaw;
    readonly bool moonlight,treasure,silent;
    readonly int mask;
    readonly float slow;
    Point2? doorwayAim;
    Point2? robotAim;
    Body? focused;
    bool activated;
    float dark,ghost,footstep;
    bool alarmPending;
    public Breed Breed { get; private set; }
    public int Index { get; private set; }
    public Room Current => rooms[Index];
    public float Scale { get; private set; }=1;
    public bool Invisible => ghost>0 || (Breed==Breed.Black && dark>0);
    public bool Acquired => Prize.Taken;
    public bool More => rooms.Any(room=>room.Props.Exists(p=>p.Active && p.Spec.Value>0));
    public float Sight(float normal) => dark>0 ? normal*.42f : normal;
    bool Has(int bit) => (mask & (1<<bit))!=0;

    public House(int stage,Difficulty difficulty,int seed,int mask,int lives)
    {
        this.mask=mask;
        // Same families as journey.js. A third card keeps its own effect
        // without triggering the family bonus a second time.
        bool Pair(int a,int b,int c) => Has(a) ? Has(b) || Has(c) : Has(b) && Has(c);
        QuickPaw=Pair(0,1,3);
        moonlight=Pair(2,8,10);
        treasure=Pair(4,9,11);
        silent=Pair(5,6,7);
        slow=(lives==1 ? .05f : .1f)*(Has(6) ? .5f : 1);
        rooms=Enumerable.Range(0,AdventureMaps.Count(stage))
            .Select(i=>new Room(AdventureMaps.Create(stage,i,seed,difficulty))).ToArray();
        rooms[0].Visited=true;
        Prize=rooms[^1].Props.Single(b=>b.Spec.Art==AdventureMaps.Target(stage));
    }

    public void Prepare(Breed breed)
    {
        Breed=breed;
        if (breed!=Breed.Cow) return;
        foreach(var room in rooms)
            for(int i=0;i<room.Props.Count;i++)
            {
                var b=room.Props[i];
                if (b.Spec.Art==Art.Stool)
                    room.Props[i]=new(b.Spec with { Cover=false, Breakable=true, Noise=300 },b.Position);
            }
    }

    public bool Pass(Body obstacle,Point2 next,float clearance)
    {
        if (obstacle.Spec.Art==Art.Table) return Breed==Breed.Tabby;
        if (obstacle.Spec.Art!=Art.Stool) return false;
        if (Breed==Breed.Munchkin) return true;
        if (Breed!=Breed.Orange) return false;
        var pos=next+Point2.Normalize(obstacle.Position-next)*clearance;
        // Leave space at doors and around the nest. Never push into an actor or loot.
        if (FloorPlan.Clamp(pos,obstacle.Radius)!=pos ||
            (MathF.Abs(pos.Y-385)<65 && MathF.Abs(pos.X-180)>100) ||
            (Index==0 && Point2.Distance(pos,FloorPlan.Nest)<85)) return false;
        foreach(var other in Current.Props)
            if (other!=obstacle && other.Active &&
                Point2.Distance(pos,other.Position)<obstacle.Radius+other.Radius+Movement.Radius*2) return false;
        foreach(var owner in Current.Owners)
            if (Point2.Distance(pos,owner.Position)<obstacle.Radius+14) return false;
        obstacle.Position=pos;
        return true;
    }

    public void Sprint(Point2 position,float volume)
    {
        if (silent || footstep>0) return;
        footstep=.42f;
        float range=90*volume;
        foreach(var owner in Current.Owners)
            if (owner.Mode!=Watch.Chase && Point2.Distance(owner.Position,position)<range)
            {
                Current.Hearing.Emit(new(position,range));
                break;
            }
    }

    public void Hide(Run run)
    {
        int coins=(treasure ? 150 : 0)+(Breed==Breed.Calico ? 100 : 0);
        if (Current.Cache==0 && coins>0 && run.TryTake(coins,0)) Current.Cache=coins;
    }

    public bool Charm()
    {
        if (Breed!=Breed.Ragdoll || Current.Charmed) return false;
        Current.Charmed=true;
        ghost=1.5f;
        return true;
    }

    public float Advance(float dt,ref Point2? target,bool hidden)
    {
        // Don't carry a held laser across the screen on arrival at a door.
        if (doorwayAim is Point2 old && target is Point2 aim && Point2.Distance(aim,old)<18)
            target=null;
        else doorwayAim=null;
        Scale=target.HasValue || hidden ? 1 : slow;
        dt*=Scale;
        dark=Math.Max(0,dark-dt);
        ghost=Math.Max(0,ghost-dt);
        footstep=Math.Max(0,footstep-dt);
        foreach(var room in rooms)
        {
            room.Hearing.Begin(dt);
            foreach(var item in room.Props)
            {
                if (item.Cooldown<=0) continue;
                if (item.Spec.Art==Art.Robot) Roll(room,item,dt);
                item.Cooldown=Math.Max(0,item.Cooldown-dt);
            }
        }
        if (alarmPending) rooms[^1].Hearing.Emit(new(Prize.Position,300));
        alarmPending=false;
        Focus(dt,ref target);
        return dt;
    }

    void Focus(float dt,ref Point2? target)
    {
        if (robotAim is Point2 old && target is Point2 aim && Point2.Distance(aim,old)<18)
        {
            target=null;
            return;
        }
        robotAim=null;
        Body? next=null;
        if (target is Point2 light)
            foreach(var b in Current.Props)
                if ((b.Spec.Art is Art.Bell or Art.Switch or Art.Robot ||
                     (Breed==Breed.Siamese && b.Spec.Art==Art.Cup && b.Active)) &&
                    Point2.Distance(light,b.Position)<=b.Radius+8) { next=b; break; }
        if (next!=focused)
        {
            if (focused!=null) focused.Charge=0;
            focused=next;
            activated=false;
        }
        if (focused==null) return;
        // While the remote control is lit the cat waits behind cover.
        var held=target;
        target=null;
        if (activated || focused.Cooldown>0) return;
        focused.Charge+=dt/(Has(7) ? .18f : .36f);
        if (focused.Charge<1) return;
        activated=true;
        focused.Charge=0;
        focused.Cooldown=3;
        switch(focused.Spec.Art)
        {
            case Art.Robot:
                robotAim=held;
                break;
            case Art.Cup:
                Current.Hearing.Emit(new(focused.Position,focused.Spec.Noise));
                break;
            case Art.Bell:
                Current.Hearing.Emit(new(focused.Position,600));
                for(int i=Index-1;i<=Index+1;i+=2)
                    if(i>=0 && i<rooms.Length)
                        rooms[i].Hearing.Emit(new(new Point2(i<Index?320:40,385),600));
                break;
            case Art.Switch:
                Blackout(6);
                focused.Cooldown=dark;
                break;
        }
    }

    static void Roll(Room room,Body robot,float dt)
    {
        var next=robot.Position+new Point2(145*dt,0);
        if (next.X>337 || !FloorPlan.Clear(robot.Position,next,room.Props,robot.Radius))
        {
            robot.Cooldown=0;
            return;
        }
        robot.Position=next;
        foreach(var b in room.Props)
            if (b.Active && b.Spec.Breakable && Point2.Distance(next,b.Position)<=robot.Radius+b.Radius)
            {
                b.Broken=true;
                room.Hearing.Emit(new(b.Position,b.Spec.Noise));
            }
    }

    public void PatrolElsewhere(float dt)
    {
        foreach(var room in rooms)
            if (room!=Current)
                foreach(var guard in room.Owners)
                    guard.Tick(dt,Point2.Zero,true,0,room.Props,room.Hearing);
    }

    public bool Cross(Movement cat,Point2? target)
    {
        if (target is not Point2 light || Math.Abs(cat.Position.Y-385)>32 ||
            Math.Abs(light.Y-385)>42) return false;
        int step=cat.Position.X>=319 && light.X>=318 ? 1 :
            cat.Position.X<=41 && light.X<=42 ? -1 : 0;
        if (step==0 || Index+step<0 || Index+step>=rooms.Length) return false;
        Index+=step;
        if (moonlight && !Current.Visited) Blackout(2.5f);
        Current.Visited=true;
        cat.Position=new(step>0?45:315,385);
        cat.Velocity=Point2.Zero;
        doorwayAim=light;
        ghost=Math.Max(ghost,.55f);
        return true;
    }

    void Blackout(float seconds) => dark=Math.Max(dark,seconds*(Has(8) ? 2 : 1));
    public void Looted()
    {
        if (Has(10)) Blackout(5);
        // The golden tin clatters when lifted. The noise is a real distraction.
        if (!silent && Prize.Spec.Art==Art.Gold) alarmPending=true;
    }
    public void Unhide()
    {
        if (Has(11)) ghost=2;
    }
    public bool Dodge()
    {
        if (!Has(9) || Current.Escaped) return false;
        Current.Escaped=true;
        ghost=2;
        return true;
    }

    public void Write(List<double> data)
    {
        int taken=0,broken=0;
        foreach(var room in rooms)
            foreach(var b in room.Props)
            {
                if (b.Taken) taken++;
                if (b.Broken && b.Spec.Art==Art.Cup) broken++;
            }
        // Negative count distinguishes this extension from a classic frame.
        data.AddRange([-1,Index,rooms.Length,(int)Prize.Spec.Art,Acquired?1:0,
            Scale,dark,Invisible?1:0,taken,broken,doorwayAim.HasValue?1:0,Current.Cache]);
    }
}
