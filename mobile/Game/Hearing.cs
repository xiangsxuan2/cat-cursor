readonly record struct Noise(Point2 Position,float Radius);

sealed class Hearing
{
    readonly List<Noise> sounds = [];
    public Point2 Origin { get; private set; }
    public float Remaining { get; private set; }
    public void Begin(float dt)
    {
        sounds.Clear();
        Remaining = Math.Max(0,Remaining-dt);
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
