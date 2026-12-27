using Heist;
using static Heist.Art;

public static class AdventureMapsTests
{
    static readonly Point2 LeftEntry=new(45,385), RightEntry=new(315,385);

    // Flood the walkable area with a little extra clearance. Test the entire
    // segment between cells, including the final step to the exact destination.
    static void CheckPaths(List<Body> props,int room,int count,Action<bool,string> check)
    {
        const int step=10;
        const float clearance=Movement.Radius+2;
        Point2[] offsets=[new(step,0),new(-step,0),new(0,step),new(0,-step)];
        HashSet<Point2> reached=[LeftEntry];
        Queue<Point2> queue=new();
        queue.Enqueue(LeftEntry);
        while(queue.TryDequeue(out var here))
        {
            foreach(var offset in offsets)
            {
                var next=here+offset;
                if(FloorPlan.Clamp(next,Movement.Radius+5)!=next || reached.Contains(next)) continue;
                if(!FloorPlan.Clear(here,next,props,clearance)) continue;
                reached.Add(next);
                queue.Enqueue(next);
            }
        }

        bool CanReach(Point2 dest) => reached.Any(cell=>Point2.DistanceSquared(cell,dest)<=step*step &&
            FloorPlan.Clear(cell,dest,props,clearance));
        if(room==0) check(CanReach(FloorPlan.Nest),"nest unreachable");
        if(room>0) check(CanReach(new(23,385)),"left exit unreachable");
        if(room+1<count) check(CanReach(RightEntry) && CanReach(new(337,385)),"right exit unreachable");
        foreach(var body in props)
        {
            if(!body.Spec.Cover) check(CanReach(body.Position),$"{body.Spec.Art} unreachable");
            if(body.Spec.Shelter) check(reached.Any(p=>Point2.Distance(p,body.Position)<=body.Radius+23),"box unreachable");
        }
    }

    static void CheckRoom(int stage,int room,int seed,int count,Art prize)
    {
        void Check(bool ok,string why)
        {
            if(!ok) throw new InvalidOperationException($"Stage {stage}, room {room}, seed {seed}: {why}");
        }
        var (props,owners)=AdventureMaps.Create(stage,room,seed,Difficulty.Normal);
        var again=AdventureMaps.Create(stage,room,seed,Difficulty.Normal);
        Check(props.Select(b=>(b.Spec,b.Position)).SequenceEqual(again.Props.Select(b=>(b.Spec,b.Position))) &&
            owners.Select(o=>(o.Position,o.Goal)).SequenceEqual(again.Owners.Select(o=>(o.Position,o.Goal))),"unstable replay");
        Check(props.Count(b=>b.Spec.Art==prize)==(room==count-1 ? 1 : 0),"expected a single prize in last room");
        foreach(var b in props)
        {
            Check(FloorPlan.Clamp(b.Position,b.Radius)==b.Position,"prop out of bounds");
            foreach(var other in props.Where(c=>c!=b))
                Check(Point2.Distance(b.Position,other.Position)>=b.Radius+other.Radius,$"{b.Spec.Art} overlaps {other.Spec.Art}");
            if(b.Spec.Art==Robot)
            {
                var cup=props.Single(c=>c.Spec.Art==Cup && c.Position.Y==b.Position.Y);
                Check(cup.Position.X>b.Position.X && FloorPlan.Clear(b.Position,cup.Position,props,b.Radius),"blocked robot");
            }
        }
        foreach(var owner in owners)
        {
            Check(FloorPlan.Clear(owner.Position,owner.Goal,props,13),"patrol intersects furniture");
            if(stage<=3)
            {
                Check(!Vision.Sees(owner.Position,owner.Angle,139,room==0 ? FloorPlan.Nest : LeftEntry,props),"unsafe arrival");
                if(room+1<count) Check(!Vision.Sees(owner.Position,owner.Angle,139,RightEntry,props),"unsafe return");
            }
        }
        if(stage==1)
        {
            var fish=props.Single(b=>b.Spec.Art==Fish);
            Check(FloorPlan.Clear(FloorPlan.Nest,fish.Position,props,Movement.Radius),"blocked tutorial");
            Check(owners.Single().Position.Y+139<fish.Position.Y,"patrol crosses tutorial");
        }
        CheckPaths(props,room,count,Check);
    }

    public static void Run()
    {
        Art[] targets=[Fish,Salmon,Gold,Fish,Salmon,Gold,Salmon,Fish,Gold];
        int[] seeds=[0,1,2,3,4,5,8,10,11,17,29,1024,20261227,-1,int.MinValue,int.MaxValue];
        for(int stage=1;stage<=targets.Length;stage++)
        {
            int count=Math.Min(stage==3 ? 2 : stage,3);
            if(AdventureMaps.Count(stage)!=count || AdventureMaps.Target(stage)!=targets[stage-1])
                throw new InvalidOperationException($"Unexpected mission {stage}");
            for(int room=0;room<count;room++)
                foreach(int seed in seeds) CheckRoom(stage,room,seed,count,targets[stage-1]);
        }

        var a=AdventureMaps.Create(9,2,1,Difficulty.Normal);
        var b=AdventureMaps.Create(9,2,2,Difficulty.Normal);
        if(a.Props.Select(p=>p.Position).SequenceEqual(b.Props.Select(p=>p.Position)) ||
            a.Owners.Select(o=>o.Goal).SequenceEqual(b.Owners.Select(o=>o.Goal)))
            throw new InvalidOperationException("Replay should vary layout and patrols");
    }
}
