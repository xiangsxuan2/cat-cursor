using static System.MathF;

public partial class Game
{
    enum Breed { Orange, Black, Tabby, Cow, Ragdoll, Calico, Munchkin, Siamese }
    static Breed breed;
    static float nextMeow;

    static void SetupMovement(int choice)
    {
        breed = (Breed)choice;
        nextMeow = 7;
        x = 180; y = 489;
        vx = vy = 0;
    }

    static bool Talent(Breed b) => On(Feature.Talent) && breed == b;

    static float MoveCat(float tx, float ty, float dt, float blend, bool pressed)
    {
        float dx = pressed ? tx-x : 0, dy = pressed ? ty-y : 0;
        if (laser > 0 && pressed) { dx = LaserX-x; dy = LaserY+22-y; }
        if (jump > 0) { dx = 0; dy = -55; }
        float pace = !On(Feature.Talent) ? 315 : breed switch { Breed.Orange => 248, Breed.Tabby => 394, _ => 315 };
        float limit = pace * perks.SpeedFactor(y - 22 < 130, Pursued, elapsed)
            * Max(.25f,1-.48f*Load*perks.LoadFactor)
            * (wet ? .5f : 1) * (boost>0 ? 1.45f : 1);
        float gain = Min(12,limit/Max(1,Distance(dx,dy)));
        vx += (dx*gain-vx)*blend; vy += (dy*gain-vy)*blend;
        if (onRobot && !pressed) { x = RobotX; y = 342; vx = vy = 0; }
        x = Math.Clamp(x+vx*dt,27,333);
        y = Math.Clamp(y+vy*dt,93,535);
        return Distance(vx,vy);
    }

    static void TryMeow(float speed)
    {
        if (!hidden && elapsed >= nextMeow && (Talent(Breed.Siamese) || (Talent(Breed.Tabby) && speed>305)))
        {
            nextMeow = elapsed+5;
            Sound(Talent(Breed.Siamese) ? 360-x : x,y-22);
            if(catching<0) cat.play(Act.meow,true);
        }
    }
}
