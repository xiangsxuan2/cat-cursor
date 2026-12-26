using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

public partial class Game
{
    static int value, weight, collected;
    static int level, deadline, target, trip;
    static readonly Random rng = new();
    enum Feature
    {
        Goal, Cards, Alert, Layout, Again, Smart, Dog,
        Camera, Dual, Special, Rules, Active, Curse, Owner,
        Talent, Load, Clock, Boxes, Cups, Mint, Water,
        Cucumber, Laser, Yarn, Robot, Sun, Noise, Faster
    }
    static readonly HashSet<Feature> options = new();
    static bool On(Feature feature) => options.Contains(feature);
    static readonly int[] prices = [100,250,100,600,250];
    static int Weight(int i) => Price(i) switch { 600 => 4, 250 => 2, _ => 1 };
    static int Capacity => On(Feature.Load) ? Math.Max(4,
        (Talent(Breed.Orange) ? 15 : Talent(Breed.Calico) ? 8 : 10) + perks.CapacityBonus) : 99;
    static float Load => On(Feature.Load) ? weight/10f : 0;
    static int Price(int i) => Talent(Breed.Calico) && i == 2 ? 600 : prices[i];
    static int Reward(int i) => (int)Round(Price(i)*perks.PriceFactor*(trip == 0 ? 1 : 1.3f));
    static bool CanTake(int i) => (collected & (1 << i)) == 0 && weight + Weight(i) <= Capacity;
    static int Available
    {
        get
        {
            int mask = 0;
            for (int i=0; i<fish.Length; i++)
                if (CanTake(i)) mask |= 1 << i;
            return mask;
        }
    }
    static bool Ready => collected != 0 && value >= target;

    [JSExport]
    public static void Begin(int choice, int stage, string flags, string deck, int bonus)
    {
        options.Clear();
        foreach (var name in flags.Split(',', StringSplitOptions.RemoveEmptyEntries))
            options.Add(Enum.Parse<Feature>(name, ignoreCase: true));
        level = Math.Max(1,stage);
        value = weight = collected = trip = 0;
        Reset(choice);
        perks = new Perks(On(Feature.Cards) ? deck : "", On(Feature.Active), On(Feature.Curse));
        SetupGuards();
        SetBonus(bonus);
        Layout();
        target = Goal();
    }

    [JSExport]
    public static void SetBonus(int bonus)
    {
        if (state == 0)
            deadline = 45 - (On(Feature.Faster) ? Math.Min(15,level-1) : 0) + perks.ExtraTime + bonus;
    }

    static void Layout()
    {
        // Seven separated sites away from the start and hiding places.
        (float x,float y)[] sites = [(78,415),(278,360),(64,196),(292,118),(185,259),(138,362),(238,210)];
        if (On(Feature.Layout))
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
        if (!On(Feature.Goal)) return 0;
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
        if (!On(Feature.Again) || state!=2 || collected==31) return;
        state=1;
        vx=vy=0;
        Unload();
    }

    static void Unload()
    {
        weight=0;
        trip=collected;
        Alert(20);
    }

    static void Collect(int i)
    {
        collected |= 1<<i;
        int price = Price(i);
        value += Reward(i);
        if (price == 600) Alert(20);
        weight += Weight(i);
        perks.OnFood();
    }

    static void CheckExit()
    {
        if (On(Feature.Clock) && elapsed>=deadline) state = 3;
        else if (state==1 && collected!=trip && Near(180,496,44))
        {
            if (Ready) state = 2;
            else if (On(Feature.Again)) Unload();
            else if (Available == 0)
            {
                // A poor load can never trap a player in an untimed, single-trip game.
                collected=weight=value=catches=0;
                catching=-1;
            }
        }
    }

    static void AddRun(List<double> data)
    {
        data.AddRange([target,On(Feature.Clock)?deadline:0,alert,trip,SmallBox?1:0,Available]);
        for(int i=0;i<5;i++) data.Add(Reward(i));
    }
}
