global using Point2 = System.Numerics.Vector2;
using static System.MathF;

// A prop's picture is independent of the capabilities consumed by each system.
enum Art { Fish, Salmon, Gold, Box, Cup, Yarn, Table, Stool, Robot }
record Spec(Art Art, float Radius, float Mass = 0, bool Cover = false, bool Shelter = false,
    float Noise = 0, float Fragility = 0, float Drag = 10, int Value = 0, int Weight = 0,
    float Motor = 0);

sealed class Body(Spec spec, Point2 position)
{
    public readonly Spec Spec = spec;
    public Point2 Position = position, Velocity;
    public bool Broken, Taken;
    public bool Active => !Broken && !Taken;
    public float Radius => Spec.Radius;
    public float Cooldown;
    public float Direction = 1;
}

static class FloorPlan
{
    public static readonly Point2 Nest = new(180,496);
    public static Point2 Clamp(Point2 p, float r) =>
        Point2.Clamp(p, new(r+3,52+r), new(357-r,553-r));

    // First hit on a finite ray. Used for sight, the visible fan and navigation.
    public static float Ray(Point2 origin, Point2 direction, float length, List<Body> props, float padding=0)
    {
        foreach(var b in props)
        {
            if (!b.Active || !b.Spec.Cover) continue;
            var delta = b.Position-origin;
            float along = Point2.Dot(delta,direction);
            float r = b.Radius+padding;
            float disc = r*r-delta.LengthSquared()+along*along;
            if (disc <= 0) continue;
            float root = Sqrt(disc);
            if (along+root > 0) length = Min(length, Max(0,along-root));
        }
        return length;
    }
    public static bool Clear(Point2 from, Point2 to, List<Body> props, float padding=0)
    {
        var delta = to-from;
        float distance = delta.Length();
        return distance < .01f || Ray(from,delta/distance,distance,props,padding) >= distance;
    }
    public static Point2 Heading(float angle) => new(Cos(angle),Sin(angle));
}

record Trait(float Speed=1, float Burden=1, float Reach=0, float Push=1, float Sound=1,
    float Sight=1, float Hide=0, float Lure=1)
{
    public static readonly Trait[] Cats = [
        new(Burden:.65f), new(Sight:.8f), new(Speed:1.12f), new(Push:1.6f),
        new(Sound:.65f), new(Reach:11), new(Hide:14), new(Lure:1.5f)
    ];
}
