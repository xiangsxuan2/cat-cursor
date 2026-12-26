using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

public partial class Game
{
    // Bit positions are shared with settings.js. Each Begin starts one kitchen.
    static int options, level, perks, evo, deadline, target, trip;
    static readonly Random rng = new();
    static bool On(int bit) => (options & (1 << bit)) != 0;
    static bool Talent(Breed b) => On(16) && breed == b;
    static int Capacity => On(17) ? Math.Max(4,
        (Talent(Breed.Orange) ? 15 : Talent(Breed.Calico) ? 8 : 10) + CapacityBonus) : 99;
    static float Load => On(17) ? weight/10f : 0;
    static int Price(int i) => Talent(Breed.Calico) && i == 2 ? 600 : prices[i];
    static int Reward(int i) => (int)Round(Price(i)*PriceFactor*(trip == 0 ? 1 : 1.3f));
    static bool Ready => collected != 0 && value >= target;

    [JSExport]
    public static void Begin(int choice, int stage, int flags, int deck, int evolution, int bonus)
    {
        options = flags;
        level = Math.Max(1,stage);
        perks = On(2) ? deck : 0;
        evo = On(13) ? evolution : 0;
        trip = 0;
        Reset(choice);
        SetupPerks();
        SetupGuards();
        SetBonus(bonus);
        Layout();
        target = Goal();
    }

    [JSExport]
    public static void SetBonus(int bonus)
    {
        if (state == 0)
            deadline = 45 - (On(30) ? Math.Min(15,level-1) : 0) + ExtraTime + bonus;
    }

    static void Layout()
    {
        // Seven separated sites away from the start and hiding places.
        (float x,float y)[] sites = [(78,415),(278,360),(64,196),(292,118),(185,259),(138,362),(238,210)];
        if (On(4))
        {
            rng.Shuffle(sites.AsSpan());
            for (int i=0; i<sites.Length; i++)
                sites[i] = (sites[i].x+rng.Next(-10,11),sites[i].y+rng.Next(-10,11));
        }
        Array.Copy(sites,fish,5);
        Array.Copy(sites,5,cups,0,2);
    }

    static int Goal()
    {
        if (!On(1)) return 0;
        // Enumerate all single-trip loads, including builds that reduce capacity.
        int best = 0;
        for (int mask=1;mask<32;mask++)
        {
            int mass=0, amount=0;
            for (int i=0;i<5;i++)
                if ((mask & (1<<i))!=0) { mass+=Weight(i); amount+=Reward(i); }
            if (mass<=Capacity) best=Math.Max(best,amount);
        }
        int quota = level switch { 1=>250, 2=>400, 3=>600, 4=>800, _=>1000+50*Math.Min(20,level-5) };
        return Math.Min(quota, best);
    }

    [JSExport]
    public static void ReturnForMore()
    {
        if (!On(5) || state!=2 || collected==31) return;
        state=1;
        weight=0;
        trip=collected;
        vx=vy=0;
        Alert(20);
    }

    static void Caught()
    {
        if (state!=1 || Safe || watch==Watch.Charmed) return;
        if (!forgiven && Talent(Breed.Ragdoll))
        {
            forgiven=true;
            watch=Watch.Charmed;
            timer=3;
            cat.play(Act.purr,true);
        }
        else if (!Rescue()) state=3;
    }

    static void AddRun(List<double> data)
    {
        data.AddRange([target,On(19)?deadline:0,alert,trip,SmallBox?1:0]);
        for(int i=0;i<5;i++) data.Add(Reward(i));
        AddGuards(data);
        AddPerks(data);
    }
}
