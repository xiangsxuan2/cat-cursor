using static System.MathF;
public partial class Game
{
    static float boost, jump, laser, laserCooldown;
    static bool hidden, wet, sun, onRobot;
    static int broken;
    static readonly (float x,float y)[] cups = [(138,362),(238,210)];
    static float LaserX => 179 + 51*Cos(3*elapsed);
    static float LaserY => 146 + 23*Sin(3*elapsed);
    static float Distance(float a,float b) => Sqrt(a*a+b*b);
    static void SetupKitchen()
    {
        boost = jump = laser = laserCooldown = 0;
        hidden = wet = sun = onRobot = false;
        broken = 0;
    }

    static void TickKitchen(float dt)
    {
        boost -= dt;
        jump -= dt;
        laser -= dt;
        laserCooldown -= dt;
    }

    static void Interact()
    {
        hidden = On(Feature.Boxes) && (Near(51,272,27) || (SmallBox && Near(319,151,23)));
        perks.SetHidden(hidden);
        wet = On(Feature.Water) && Near(232,397,28);
        sun = On(Feature.Sun) && Near(49,105,34);
        onRobot = On(Feature.Robot) && Near(RobotX,320,23);
        if (On(Feature.Mint) && (broken&4)==0 && Near(312,302,23)) { broken |= 4; boost = perks.BoostDuration; if (catching<0) cat.play(Act.roll,true); }
        if (On(Feature.Cucumber) && (broken&8)==0 && Near(109,161,23)) { broken |= 8; jump = Talent(Breed.Munchkin) ? .12f : .26f; }
        if (On(Feature.Laser) && laserCooldown<=0 && Near(LaserX,LaserY,19)) { laser = .38f; laserCooldown = 3; }
        if (On(Feature.Yarn) && (broken&16)==0 && Near(51,356,22)) { broken |= 16; Sound(51,356); if (catching<0) cat.play(Act.bothPaws,true); }
        for(int i=0;On(Feature.Cups) && i<cups.Length;i++)
        {
            var cup = cups[i];
            if ((broken & (1<<i))!=0 || !Near(cup.x,cup.y,Talent(Breed.Cow) ? 35 : 21)) continue;
            broken |= 1<<i;
            Sound(cup.x,cup.y);
            value += perks.CupBonus;
            if (Talent(Breed.Cow)) value += 100;
        }
    }

    static void AddKitchen(List<double> data)
    {
        data.AddRange([value, Load, ownerX, ownerY, angle, (int)watch, Range, HalfAngle,
            hidden?1:0, broken, nx, ny, noise, boost, jump, LaserX, LaserY, laser,
            wet?1:0, sun?1:0, onRobot?1:0, Capacity, weight]);
        for(int i=0;i<fish.Length;i++) data.Add(Price(i));
        foreach(var p in cups) data.AddRange([p.x,p.y]);
    }
}
