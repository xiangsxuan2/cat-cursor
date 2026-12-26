#nullable enable
using Heist;

sealed class Swipe(Run run)
{
    public Body? Paw { get; private set; }
    public float Progress { get; private set; }

    // Keep the world object and its animation clock on the C# side.
    public bool Tick(float dt, Point2 cat, List<Body> props, float reach, bool collecting)
    {
        if (Paw!=null)
        {
            Progress+=dt;
            if (!Paw.Taken && Progress>=Pickup.Contact)
            {
                if (Pickup.CanFinish(Point2.Distance(cat,Paw.Position),Paw.Radius,reach) &&
                    FloorPlan.Clear(cat,Paw.Position,props)) Take(Paw);
                else Paw=null;
            }
            if (Progress>=Pickup.Duration) Paw=null;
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
            if (!Pickup.CanStart(gap,extra) || gap>=closest || !FloorPlan.Clear(cat,b.Position,props)) continue;
            best = b;
            closest = gap;
        }
        return best;
    }
    public void Take(Body b)
    {
        if (!b.Active || !run.TryTake(b.Spec.Value,b.Spec.Weight)) return;
        b.Taken = true;
    }
    public void Clear()
    {
        Paw = null;
        Progress = 0;
    }
}
