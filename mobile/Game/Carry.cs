#nullable enable
using static System.MathF;

sealed class Carry
{
    public int Weight { get; private set; }
    public int Value { get; private set; }
    public float Speed(float burden) => Max(.36f,1-.055f*Weight*burden);
    public const float Contact = .12f;
    public Body? Paw { get; private set; }
    public float Progress { get; private set; }

    // Pickup timing belongs to the bag. Animation observes the result.
    public bool Tick(float dt, Point2 cat, List<Body> props, float reach, bool collecting)
    {
        if (Paw!=null)
        {
            Progress+=dt;
            if (!Paw.Taken && Progress>=Contact)
            {
                if (Point2.Distance(cat,Paw.Position)<=Paw.Radius+40+reach &&
                    FloorPlan.Clear(cat,Paw.Position,props)) Take(Paw);
                else Paw=null;
            }
            if (Progress>=.45f) Paw=null;
        }
        if (Paw!=null || !collecting) return false;
        Paw=Nearby(cat,props,reach);
        Progress=0;
        return Paw!=null;
    }

    Body? Nearby(Point2 cat, List<Body> props, float extra)
    {
        Body? best = null;
        float closest = float.MaxValue;
        foreach (var b in props)
        {
            if (!b.Active || b.Spec.Value<=0) continue;
            float gap = Point2.Distance(b.Position,cat)-b.Radius;
            if (gap > 27+extra || gap>=closest || !FloorPlan.Clear(cat,b.Position,props)) continue;
            best = b;
            closest = gap;
        }
        return best;
    }
    public void Take(Body b)
    {
        if (!b.Active || b.Spec.Value<=0) return;
        b.Taken = true;
        Weight += b.Spec.Weight;
        Value += b.Spec.Value;
    }
    public void Clear()
    {
        Weight = Value = 0;
        Paw = null;
        Progress = 0;
    }
}
