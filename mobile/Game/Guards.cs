using Heist;
using static System.MathF;

sealed class Owner
{
    readonly Guard guard;
    public Point2 Position;
    public float Angle;
    public Owner(Point2 from,Point2 to,GuardSettings settings=null)
    {
        Position=from;
        guard=new(from,to,settings??GuardSettings.Standard);
        Angle=Atan2(to.Y-from.Y,to.X-from.X);
    }
    public Watch Mode => guard.Mode;
    public Point2 Goal => guard.Goal;
    const float Radius=13;

    public bool Tick(float dt,Point2 cat,bool concealed,float range,List<Body> props,Hearing hearing)
    {
        bool seen=!concealed && Vision.Sees(Position,Angle,range,cat,props);
        var action=guard.Decide(dt,Position,seen ? cat : null,seen ? null : hearing.Listen(Position));
        if (action==GuardAction.Capture) return true;
        if (action==GuardAction.Scan) Angle+=dt*2.6f;
        else Navigate(dt,guard.Speed,props);
        return false;
    }

    void Navigate(float dt,float speed,List<Body> props)
    {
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
    }
}
