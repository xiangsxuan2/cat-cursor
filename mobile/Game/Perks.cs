using static System.MathF;

enum Card
{
    Pads, Night, Still, Liquid, Runner, Mint, Escape,
    Bag, Legs, Fortune, Paws, Demolition, Life, Time, Vanish,
    Start, Box, Spring, Cloak, Freeze, Haste, Surge,
    Heavy, Mad, Overtime, Greed, Wind, Feast, Net
}

// A fresh instance owns the selected cards and all effect timers for one kitchen.
sealed class Perks
{
    readonly HashSet<Card> cards = new();
    readonly bool active;
    public bool Has(Card card) => cards.Contains(card);

    float cloakLeft, freezeLeft, sprintLeft, stillTime, launchLeft;
    public float Cooldown { get; private set; }
    bool inCrate;
    public int Lives { get; private set; }
    bool vanished;
    public bool Safe => cloakLeft > 0;
    public float Distract => freezeLeft;
    public float Detection =>
        (Has(Card.Still) && stillTime >= 1 ? .5f : 1) *
        (Has(Card.Mad) ? 1.25f : 1) * (Has(Card.Overtime) ? 1.2f : 1);
    public float Silence => Has(Card.Pads) ? .6f : 1;
    public bool SmallBox => Has(Card.Liquid);
    public float Reach => 34 + (Has(Card.Paws) ? 12 : 0) + (Has(Card.Net) ? 16 : 0);
    public float LoadFactor => (Has(Card.Legs) ? .7f : 1)
        * (Has(Card.Heavy) ? .5f : 1) * (Has(Card.Bag) ? .9f : 1);
    public float BoostDuration => Has(Card.Mint) ? 10 : 5;
    public int CapacityBonus => (Has(Card.Bag) ? 3 : 0) + (Has(Card.Heavy) ? 6 : 0);
    public int ExtraTime => (Has(Card.Time) ? 5 : 0) + (Has(Card.Overtime) ? 10 : 0);
    public float PriceFactor => 1 + (Has(Card.Fortune) ? .25f : 0) + (Has(Card.Greed) ? .5f : 0)
        + (Has(Card.Feast) ? .35f : 0);

    public float SpeedFactor(bool shadow, bool pursued, float elapsed)
    {
        float bonus = (Has(Card.Runner) ? .15f : 0) + (Has(Card.Wind) ? .25f : 0)
            + (Has(Card.Night) && shadow ? .3f : 0)
            + (Has(Card.Escape) && pursued ? .35f : 0)
            + (Has(Card.Start) && elapsed < 5 ? .35f : 0)
            + (Has(Card.Mad) ? .25f : 0) - (Has(Card.Heavy) ? .15f : 0)
            - (Has(Card.Greed) ? .2f : 0)
            + (sprintLeft > 0 ? .5f : 0) + (launchLeft > 0 ? .35f : 0);
        return 1 + bonus;
    }

    public Perks(string deck, bool active, bool allowContracts)
    {
        this.active = active;
        foreach (var name in deck.Split(',', StringSplitOptions.RemoveEmptyEntries))
        {
            var card = Enum.Parse<Card>(name);
            if (!allowContracts && card is (Card.Heavy or Card.Mad or Card.Overtime or Card.Greed)) continue;
            cards.Add(card);
        }
        Lives = Has(Card.Life) ? 1 : 0;
    }

    public void Tick(float dt, float speed)
    {
        Cooldown = Max(0, Cooldown - dt);
        cloakLeft = Max(0, cloakLeft - dt);
        freezeLeft = Max(0, freezeLeft - dt);
        sprintLeft = Max(0, sprintLeft - dt);
        launchLeft = Max(0, launchLeft - dt);
        if (speed <= 16) stillTime += dt;
        else
        {
            if (stillTime >= 1 && Has(Card.Spring)) launchLeft = 1.5f;
            stillTime = 0;
        }
    }

    public void SetHidden(bool hidden)
    {
        if (inCrate && !hidden)
        {
            if (Has(Card.Box)) cloakLeft = Max(cloakLeft, 1.2f);
        }
        inCrate = hidden;
    }

    public void OnFood()
    {
        if (!vanished && Has(Card.Vanish)) cloakLeft = Max(cloakLeft, 2);
        vanished = true;
    }

    public int CupBonus => Has(Card.Demolition) ? 200 : 0;

    public bool Rescue()
    {
        if (Lives == 0) return false;
        Lives--;
        cloakLeft = Max(cloakLeft, 3);
        return true;
    }

    int Skill => !active ? 0 : 1 + (Has(Card.Cloak) ? 1 : 0) + (Has(Card.Freeze) ? 2 : 0);

    public void Activate()
    {
        if (Skill == 0 || Cooldown > 0) return;
        Cooldown = Has(Card.Haste) ? 6 : 10;
        sprintLeft = Has(Card.Surge) ? 4 : 2;
        if (Has(Card.Cloak)) cloakLeft = Max(cloakLeft, 2);
        if (Has(Card.Freeze)) freezeLeft = Max(freezeLeft, 2);
    }

    public void WriteFrame(List<double> data) =>
        data.AddRange([Skill, Cooldown, cloakLeft, freezeLeft, Lives]);
}
