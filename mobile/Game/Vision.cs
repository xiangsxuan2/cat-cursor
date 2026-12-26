#nullable enable
using static System.MathF;

static class Vision
{
    public const float HalfAngle=.64f;
    public const int Segments=56;
    public static Body? Shelter(Point2 cat,List<Body> props,float extra)
    {
        foreach(var b in props)
            if (b.Active && b.Spec.Shelter && Point2.Distance(b.Position,cat)<=b.Radius+23+extra)
                return b;
        return null;
    }

    public static bool Sees(Point2 origin,float facing,float range,Point2 target,List<Body> props)
    {
        var delta=target-origin;
        float d=delta.Length();
        return d<=range && (d<.001f || Point2.Dot(delta,FloorPlan.Heading(facing))>=Cos(HalfAngle)*d)
            && FloorPlan.Clear(origin,target,props);
    }

    public static void Fan(List<double> data,Point2 origin,float facing,float range,List<Body> props)
    {
        data.Add(Segments+1);
        for(int i=0;i<=Segments;i++)
        {
            var ray=FloorPlan.Heading(facing-HalfAngle+2*HalfAngle*i/Segments);
            var end=origin+ray*FloorPlan.Ray(origin,ray,range,props);
            data.Add(end.X);
            data.Add(end.Y);
        }
    }
}
