using static System.MathF;

static class Push
{
    static Point2 Normal(Point2 delta,float distance) => distance>.001f ? delta/distance : Point2.UnitX;

    static void Impact(Body b,float speed,float volume,Action<Noise> emit)
    {
        if (!b.Active || b.Spec.Noise<=0 || speed<18) return;
        if (b.Spec.Fragility>0 && speed>=b.Spec.Fragility) b.Broken=true;
        if (b.Cooldown>0 && !b.Broken) return;
        emit(new(b.Position,b.Spec.Noise*volume));
        b.Cooldown=.75f;
    }

    static void Bound(Body b)
    {
        // Keep movable obstacles outside the landing area.
        var offset=b.Position-FloorPlan.Nest;
        float limit=b.Radius+44;
        if (offset.Length()<limit) b.Position=FloorPlan.Nest+Normal(offset,offset.Length())*limit;
        var next=FloorPlan.Clamp(b.Position,b.Radius);
        if (next!=b.Position)
        {
            if (b.Spec.Motor>0) b.Direction*=-1;
            b.Velocity=Point2.Zero;
        }
        b.Position=next;
    }

    public static void Step(float dt,Movement cat,List<Body> props,Trait trait,Action<Noise> emit)
    {
        foreach(var b in props)
        {
            if (!b.Active) continue;
            b.Cooldown-=dt;
            if (b.Spec.Motor>0) b.Velocity=new(b.Direction*b.Spec.Motor,0);
            if (b.Spec.Mass<=0 && b.Spec.Motor==0) continue;
            b.Position+=b.Velocity*dt;
            b.Velocity*=Exp(-b.Spec.Drag*dt);
            Bound(b);
        }
        // Resolve chains as pairs. Momentum, sound and breakage depend only on properties.
        for(int pass=0;pass<5;pass++)
        {
            for(int i=0;i<props.Count;i++)
            {
                var b=props[i];
                if (!b.Active) continue;
                var delta=b.Position-cat.Position;
                float d=delta.Length(), overlap=b.Radius+Movement.Radius-d;
                if (overlap>0)
                {
                    var n=Normal(delta,d);
                    float speed=Max(0,Point2.Dot(cat.Velocity-b.Velocity,n));
                    if (pass==0) Impact(b,speed,trait.Sound*trait.Lure,emit);
                    if (!b.Active) continue;
                    float share=b.Spec.Mass>0 ? trait.Push/(trait.Push+b.Spec.Mass) : 0;
                    if (share>0)
                    {
                        b.Position+=n*overlap*share;
                        if (pass==0) b.Velocity+=n*speed*share;
                        Bound(b);
                    }
                    cat.Position=FloorPlan.Clamp(cat.Position-n*overlap*(1-share),Movement.Radius+5);
                }
                for(int j=i+1;j<props.Count && b.Active;j++)
                {
                    var other=props[j];
                    if (!other.Active) continue;
                    delta=other.Position-b.Position;
                    d=delta.Length();
                    overlap=b.Radius+other.Radius-d;
                    if (overlap<=.001f) continue;
                    var n=Normal(delta,d);
                    float speed=Max(0,Point2.Dot(b.Velocity-other.Velocity,n));
                    Impact(b,speed,1,emit);
                    Impact(other,speed,1,emit);
                    if (!b.Active || !other.Active) continue;
                    float a=b.Spec.Mass>0 ? 1/b.Spec.Mass : 0;
                    float c=other.Spec.Mass>0 ? 1/other.Spec.Mass : 0;
                    if (a+c==0)
                    {
                        if (b.Spec.Motor>0) { b.Direction*=-1; b.Position-=n*overlap; }
                        if (other.Spec.Motor>0) { other.Direction*=-1; other.Position+=n*overlap; }
                        continue;
                    }
                    float f=a/(a+c);
                    if (a>0) { b.Position-=n*overlap*f; b.Velocity-=n*speed*f; Bound(b); }
                    if (c>0) { other.Position+=n*overlap*(1-f); other.Velocity+=n*speed*(1-f); Bound(other); }
                }
            }
        }
    }
}
