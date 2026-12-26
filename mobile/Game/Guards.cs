using static System.MathF;

enum Watch { Patrol, Investigate, Chase, Search }

sealed class Owner
{
    readonly Point2 first,second;
    public Point2 Position;
    public float Angle;
    public Owner(Point2 from,Point2 to)
    {
        Position=first=from;
        Goal=second=to;
        Angle=Atan2(to.Y-from.Y,to.X-from.X);
    }
    public Watch Mode { get; private set; }
    public Point2 Goal { get; private set; }
    bool reverse;
    float timer;
    const float Radius=13;

    public bool Tick(float dt,Point2 cat,bool concealed,float range,List<Body> props,Hearing hearing)
    {
        // Moving cover can displace a guard. Never observe from inside cover.
        foreach(var b in props)
        {
            if (!b.Active || !b.Spec.Cover) continue;
            var offset=Position-b.Position;
            if (offset.Length()<b.Radius+Radius)
                Position=b.Position+(offset.Length()>.01f ? Point2.Normalize(offset) : Point2.UnitX)*(b.Radius+Radius);
        }
        Position=FloorPlan.Clamp(Position,Radius);
        timer-=dt;
        if (!concealed && Vision.Sees(Position,Angle,range,cat,props))
        {
            Mode=Watch.Chase;
            Goal=cat;
            if (Point2.Distance(Position,cat)<26) return true;
        }
        else if (hearing.Listen(Position) is Point2 noise)
        {
            Mode=Watch.Investigate;
            Goal=noise;
            timer=4;
        }
        else if (Mode==Watch.Chase)
        {
            // Follow only the last visible location.
            Mode=Watch.Search;
            timer=2.4f;
        }
        if (Mode is Watch.Search or Watch.Investigate && timer<=0)
        {
            Mode=Watch.Patrol;
            Goal=reverse ? first : second;
        }
        if (Point2.Distance(Position,Goal)<7)
        {
            if (Mode!=Watch.Patrol) { Angle+=dt*2.6f; return false; }
            reverse=!reverse;
            Goal=reverse ? first : second;
        }

        float speed=Mode switch { Watch.Chase=>173, Watch.Patrol=>54, _=>107 };
        var step=Goal-Position;
        // Slide around circular obstacles, keeping the chosen side until the route is clear.
        if (step.Length()>.01f)
        {
            var dir=Point2.Normalize(step);
            var next=Position+dir*Min(step.Length(),dt*speed);
            foreach(var b in props)
            {
                if (!b.Active || !b.Spec.Cover) continue;
                float r=b.Radius+Radius;
                if (Point2.Distance(next,b.Position)>=r) continue;
                var normal=Point2.Normalize(Position-b.Position);
                var tangent=new Point2(-normal.Y,normal.X);
                if (Point2.Dot(tangent,dir)<0) tangent=-tangent;
                next=Position+tangent*speed*dt;
            }
            Angle=Atan2(next.Y-Position.Y,next.X-Position.X);
            Position=FloorPlan.Clamp(next,Radius);
        }
        return false;
    }
}
