// Run from mobile with 'dotnet run --project Tests'. No WASM runtime required.
[System.Runtime.Versioning.SupportedOSPlatform("browser")]
static class Regression
{
    public static void Main() => Game.RunTests();
}

public partial class Game
{
    static int checks;
    static void Check(bool condition, string name)
    {
        if (!condition) throw new InvalidOperationException($"{name}: breed {breed}, stage {level}, flags {string.Join(',',options)}, value {value}, weight {weight}, state {state}");
        checks++;
    }

    static string Cards(params Card[] cards) => string.Join(',',cards);

    // Place the cat at a map coordinate, then run ordinary gameplay and animation.
    static void Stand(float px, float py, int frames=1)
    {
        x = px;
        y = py + 22;
        vx = vy = 0;
        for (int i=0; i<frames; i++) Step(.02,x,y);
    }

    static void Take(int i) => Stand(fish[i].x,fish[i].y,10);

    static void Goals()
    {
        // Independent 0/1 knapsack check against the game's subset enumeration.
        foreach (Breed b in Enum.GetValues<Breed>())
        foreach (string deck in new[] { "", Cards(Card.Bag), Cards(Card.Greed, Card.Fortune), string.Join(',',Enum.GetNames<Card>()) })
        {
            int previous = 0;
            foreach (int stage in new[] {1,2,3,4,5,10,15,25,80,10000})
            {
                Begin((int)b,stage,"goal,cards,curse,talent,load,clock,faster",deck,0);
                int[] best = new int[Capacity+1];
                for (int i=0; i<fish.Length; i++)
                    for (int n=Capacity; n>=Weight(i); n--)
                        best[n] = Math.Max(best[n],best[n-Weight(i)] + Reward(i));
                Check(target > 0 && target >= previous && target <= best[Capacity], "achievable single trip goal");
                Check(deadline >= 30 && deadline <= 45 + perks.ExtraTime, "bounded timer");
                previous = target;
            }
        }
    }

    static void Disabled()
    {
        Begin(1,30,string.Join(',',Enum.GetNames<Feature>()),string.Join(',',Enum.GetNames<Card>()),3);
        Check(second.Active && dog.Active && Camera && rules != 0 && !perks.Safe, "advanced setup");
        Begin(1,30,"",Cards(Card.Bag),0);
        var frame = Step(.02,-1,0);
        Check(state == 0 && elapsed == 0 && frame[62] == 0 && frame[63] == 0, "menu and no timer/goal");
        Check(!second.Active && !dog.Active && !Camera && rules == 0 && challenge == Challenge.None, "enemies reset");
        Check(!perks.Safe && !SmallBox && !perks.Has(Card.Bag) && perks.Lives == 0 && Load == 0, "build reset");
        Check(fish[0] == (78,415) && cups[0] == (138,362), "fixed layout restored");
        elapsed = 60;
        Stand(ownerX,ownerY);
        Stand(51,272);
        Check(!hidden, "crate disabled");
        Stand(138,362);
        Stand(312,302);
        Stand(232,397);
        Check(!wet, "puddle disabled");
        Stand(109,161);
        Stand(LaserX,LaserY);
        Stand(51,356);
        Stand(RobotX,320);
        Check(!onRobot, "robot disabled");
        Stand(49,105);
        Activate();
        Alert(100);
        Check(state == 1 && perks.Cooldown == 0 && alert == 0 && noise <= 0, "disabled hazards and skill");
        Check(broken == 0 && !sun && laser <= 0 && boost <= 0 && jump <= 0, "disabled interactions");
        Take(0);
        Stand(180,496);
        ReturnForMore();
        Check(state == 2 && value == 100 && trip == 0 && Load == 0, "single food exit and no rerun");
    }

    static void Trips()
    {
        Begin(0,1,"goal,alert,again,load","",0);
        Stand(180,496);
        Check(state == 1 && target == 250, "empty nest cannot win");
        var p = fish[1];
        for (int i=0; i<60; i++) Step(.02,p.x,p.y+22);
        Check(collected == 2 && value == 250 && weight == 2, "move to food, collect exactly once");
        for (int i=0; i<60; i++) Step(.02,180,518);
        Check(state == 2 && Ready, "walk into nest");
        ReturnForMore();
        Check(state == 1 && trip == 2 && weight == 0 && value == 250 && alert == 20, "unload, keep score and raise alert");
        Stand(180,496);
        Take(1);
        Check(state == 1 && value == 250, "cannot immediately exit or recollect");
        Take(3);
        Check(value == 1030 && weight == 4 && alert == 40, "gold, 30 percent premium");
        Stand(180,496);
        Check(state == 2, "second exit");

        Begin(5,25,"goal,talent,load","",0);
        Take(0); Take(1); Take(3); Take(2);
        Check(weight == 7 && target == 1200 && !Ready, "overweight pickup rejected");
        Stand(180,496);
        Check(state == 1 && collected == 0 && weight == 0 && value == 0, "single trip dead end recovered");
        Take(2); Take(3);
        Stand(180,496);
        Check(state == 2 && value == 1200, "calico goal reachable");

        Begin(0,3,"goal,again,load","",0);
        Take(0);
        Stand(180,496);
        Check(state == 1 && trip == 1 && weight == 0 && value == 100, "below goal deposit");
    }

    static void GuardsAndSkills()
    {
        Begin(0,1,"clock","",0);
        SetBonus(2);
        Check(deadline == 47, "home bonus before start");
        Take(1);
        SetBonus(3);
        Check(deadline == 47, "timer locked after start");
        elapsed = deadline - .01f;
        Stand(180,496);
        Check(state == 3, "timeout takes priority over exit");

        Begin(0,1,"alert,owner,boxes,cups,noise","",0);
        Stand(138,362);
        Check(watch == Watch.Inspect && alert == 15 && noise > 0, "cup attracts owner");
        Stand(51,272,10);
        Check(hidden && alert < 15 && alert > 13, "crate reduces alert");
        Stand(ownerX,ownerY);
        Check(state == 3 && alert >= 30, "owner catches player");

        Begin(0,6,"alert,camera","",0);
        Stand(CameraX,CameraY+80);
        Check(scanning && alert == 40, "camera without patrol");
        Begin(0,5,"dog,special","",0);
        Stand(dog.X,dog.Y);
        Check(state == 3 && challenge == Challenge.Hound, "dog challenge without patrol");
        Begin(0,5,"dual,owner","",0);
        Stand(second.X,second.Y);
        Check(state == 3 && challenge == Challenge.None, "second patrol without challenge");

        Begin(0,1,"cards,active,owner",Cards(Card.Life,Card.Haste,Card.Cloak,Card.Freeze),0);
        Activate();
        Check(perks.Cooldown == 0, "no activation before playing");
        Stand(180,496);
        Activate();
        Stand(ownerX,ownerY);
        Check(perks.Safe && perks.Distract > 0 && perks.Lives == 1 && perks.SpeedFactor(y - 22 < 130, Pursued, elapsed) > 1 && state == 1, "active skills");
        float left = perks.Cooldown;
        Activate();
        Check(left > 5 && left < 6 && perks.Cooldown == left, "cooldown enforced");
        perks.Tick(3,0);
        Stand(ownerX,ownerY);
        Check(perks.Lives == 0 && state == 1 && perks.Safe, "rescue consumed");
        perks.Tick(4,0);
        Stand(ownerX,ownerY);
        Check(state == 3, "no second rescue");

        Begin(0,1,"cards,boxes",Cards(Card.Box,Card.Vanish,Card.Greed),0);
        Take(0);
        Check(perks.Safe && value == 100, "first food perks and disabled tradeoffs");
        perks.Tick(3,0);
        Take(1);
        Check(!perks.Safe, "first food protection only once");
        Stand(51,272);
        Stand(51,230);
        Check(!hidden && perks.Safe, "crate exit immediately grants protection");
    }

    static void Isolation()
    {
        foreach (var feature in Enum.GetValues<Feature>())
        {
            Begin(0,6,feature.ToString().ToLowerInvariant(),Cards(Card.Bag),0);
            Check(options.SetEquals([feature]), $"isolated {feature}");
            Check(value == 0 && weight == 0 && collected == 0 && trip == 0, "new kitchen");
            Check(perks.Has(Card.Bag) == (feature == Feature.Cards), "card switch");
        }
        Begin(0,6,"clock,camera,alert","",0);
        // Repeat the same run without resting, including a camera scan.
        for(int i=0;i<30;i++)
        {
            x = 181; y = CameraY + 100;
            for(int j=0;j<20;j++) Step(.02,181,530);
            Check(Math.Abs(vy-315) < 1, "running speed stays constant");
        }
        Check(alert > 0, "camera still raises alert");
        Begin(0,1,"load","",0);
        Take(3);
        for(int j=0;j<20;j++) Step(.02,292,530);
        Check(vy < 260 && vy > 245, "load still slows movement");
        Begin(0,1,"sun","",0);
        Stand(49,105);
        Check(sun && cat.act == Act.sleep, "sun nap");
    }

    public static void RunTests()
    {
        Isolation();
        Goals();
        Disabled();
        Trips();
        GuardsAndSkills();
        Console.WriteLine($"PASS: {checks} gameplay checks");
    }
}
