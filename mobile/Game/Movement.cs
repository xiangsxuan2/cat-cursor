using static System.MathF;

sealed class Movement
{
    public Point2 Position = FloorPlan.Nest;
    public Point2 Velocity;
    public const float Radius = 15;
    public void Move(float dt,Point2? target,float speed)
    {
        var delta = target.HasValue ? target.Value-Position : Point2.Zero;
        float gain = Min(13,speed/Max(1,delta.Length()));
        Velocity = target.HasValue ? Point2.Lerp(Velocity,delta*gain,1-Exp(-22*dt)) : Point2.Zero;
        Position = FloorPlan.Clamp(Position+Velocity*dt,Radius+5);
    }
}
