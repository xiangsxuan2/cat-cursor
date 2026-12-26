readonly record struct Noise(Point2 Position,float Radius);

sealed class Hearing
{
    readonly List<Noise> sounds = [];
    public bool Triggered=>sounds.Count>0;
    public Point2 Origin { get; private set; }
    public float Remaining { get; private set; }
    public void Begin(float dt)
    {
        sounds.Clear();
        Remaining = Math.Max(0,Remaining-dt);
    }
    public void Contacts(Point2 cat,List<Body> props,float volume)
    {
        foreach(var b in props)
        {
            if (!b.Active || b.Spec.Noise<=0) continue;
            float gap=Point2.Distance(cat,b.Position)-b.Radius-Movement.Radius;
            if (gap>3) b.Touching=false;
            if (gap>.1f || b.Touching) continue;
            b.Touching=true;
            b.Broken=b.Spec.Breakable;
            Emit(new(b.Position,b.Spec.Noise*volume));
        }
    }

    public void Emit(Noise sound)
    {
        sounds.Add(sound);
        Origin = sound.Position;
        Remaining = .8f;
    }
    public Point2? Listen(Point2 listener)
    {
        Point2? best=null;
        float strength=0;
        foreach(var sound in sounds)
        {
            float margin=sound.Radius-Point2.Distance(listener,sound.Position);
            if (margin<=strength) continue;
            strength=margin;
            best=sound.Position;
        }
        return best;
    }
}
