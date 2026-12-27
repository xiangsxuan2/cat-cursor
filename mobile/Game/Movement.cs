using static System.MathF;

sealed class Movement
{
    public Point2 Position = FloorPlan.Nest;
    public Point2 Velocity;
    public const float Radius = 15;
    public void Move(float dt,Point2? target,float speed,List<Body> props,float response=1,House house=null)
    {
        var delta = target.HasValue ? target.Value-Position : Point2.Zero;
        float gain = Min(13,speed/Max(1,delta.Length()));
        Velocity = target.HasValue ? Point2.Lerp(Velocity,delta*gain,1-Exp(-22*response*dt)) : Point2.Zero;
        var next = FloorPlan.Clamp(Position+Velocity*dt,Radius+5);
        // Slide along furniture. The light can cross cover, the cat cannot.
        foreach (var b in props)
        {
            if (!b.Active || !b.Spec.Cover) continue;
            var offset=next-b.Position;
            float clearance=b.Radius+Radius;
            if (offset.LengthSquared()>=clearance*clearance) continue;
            if (house?.Pass(b,next,clearance)==true) continue;
            var normal=Point2.Normalize(offset);
            next=b.Position+normal*clearance;
            Velocity-=normal*Min(0,Point2.Dot(Velocity,normal));
        }
        Position=FloorPlan.Clamp(next,Radius+5);
    }
}
