using System.Runtime.InteropServices.JavaScript;
using static System.MathF;

public partial class Game
{
    // Wire IDs in wwwroot/perks.js. The last three bits last for one kitchen.
    enum Card
    {
        Pads, Night, Still, Liquid, Runner, Stamina, Mint, Escape,
        Bag, Legs, Fortune, Paws, Demolition, Life, Time, Vanish,
        Start, Box, Snack, Spring, Cloak, Freeze, Haste, Surge,
        Heavy, Mad, Overtime, Greed, Wind, Feast, Net
    }

    static bool Has(Card card) => On(2) && (perks & (1 << (int)card)) != 0
        && (card is not (>= Card.Heavy and <= Card.Greed) || On(14));
    static bool Path(Breed b, int path) => On(13) && breed == b && evo == path;

    static float cloakLeft, freezeLeft, sprintLeft, cooldown, stillTime, launchLeft;
    static bool inCrate;
    static int lives;
    static bool vanished;
    static bool Safe => cloakLeft > 0;
    static float Distract => freezeLeft;
    static float Detection =>
        (Has(Card.Still) && stillTime >= 1 ? .5f : 1) *
        (Has(Card.Mad) ? 1.25f : 1) * (Has(Card.Overtime) ? 1.2f : 1) *
        (Path(Breed.Black, 2) ? .75f : 1);
    static float Silence => Has(Card.Pads) ? .6f : 1;
    static bool SmallBox => Talent(Breed.Munchkin) || Has(Card.Liquid) || Path(Breed.Munchkin, 1);
    static float Reach => 34 + (Has(Card.Paws) ? 12 : 0) + (Has(Card.Net) ? 16 : 0)
        + (Path(Breed.Munchkin, 1) ? 14 : 0) + (Path(Breed.Siamese, 2) ? 10 : 0);
    static float LoadFactor => (Has(Card.Legs) ? .7f : 1) * (Path(Breed.Orange, 1) ? .5f : 1)
        * (Has(Card.Heavy) ? .5f : 1) * (Has(Card.Bag) ? .9f : 1);
    static float EnergyFactor => Path(Breed.Tabby, 2) ? 0 : Has(Card.Stamina) ? .6f : 1;
    static float BoostDuration => Has(Card.Mint) ? 10 : 5;
    static int CapacityBonus => (Has(Card.Bag) ? 3 : 0) + (Has(Card.Heavy) ? 6 : 0)
        + (Path(Breed.Orange, 2) ? 5 : 0) + (Path(Breed.Calico, 2) ? 4 : 0);
    static int ExtraTime => (Has(Card.Time) ? 5 : 0) + (Has(Card.Overtime) ? 10 : 0);
    static float PriceFactor => 1 + (Has(Card.Fortune) ? .25f : 0) + (Has(Card.Greed) ? .5f : 0)
        + (Has(Card.Feast) ? .35f : 0) + (Path(Breed.Orange, 1) ? .25f : 0)
        + (Path(Breed.Cow, 1) || Path(Breed.Ragdoll, 2) ? .15f : 0)
        + (Path(Breed.Calico, 1) ? .4f : 0);

    static float MoveFactor
    {
        get
        {
            float bonus = (Has(Card.Runner) ? .15f : 0) + (Has(Card.Wind) ? .25f : 0)
                + (Has(Card.Night) && y - 22 < 130 ? .3f : 0)
                + (Has(Card.Escape) && Pursued ? .35f : 0)
                + (Has(Card.Start) && elapsed < 5 ? .35f : 0)
                + (Has(Card.Mad) ? .25f : 0) - (Has(Card.Heavy) ? .15f : 0)
                - (Has(Card.Greed) ? .2f : 0)
                + (sprintLeft > 0 ? .5f : 0) + (launchLeft > 0 ? .35f : 0);
            if (Path(Breed.Tabby, 1)) bonus += .3f;
            if (Path(Breed.Tabby, 2) || Path(Breed.Munchkin, 2) || Path(Breed.Siamese, 1))
                bonus += .15f;
            if (Path(Breed.Orange, 2) || Path(Breed.Calico, 2)) bonus += .2f;
            if (Path(Breed.Black, 1) || Path(Breed.Black, 2) || Path(Breed.Cow, 2) || Path(Breed.Ragdoll, 1))
                bonus += .1f;
            return 1 + bonus;
        }
    }

    static void SetupPerks()
    {
        freezeLeft = sprintLeft = cooldown = stillTime = launchLeft = 0;
        cloakLeft = Path(Breed.Black, 1) ? 4 : 0;
        inCrate = vanished = false;
        lives = (Has(Card.Life) ? 1 : 0) + (Path(Breed.Ragdoll, 1) ? 1 : 0);
    }

    static void TickPerks(float dt)
    {
        cooldown = Max(0, cooldown - dt);
        cloakLeft = Max(0, cloakLeft - dt);
        freezeLeft = Max(0, freezeLeft - dt);
        sprintLeft = Max(0, sprintLeft - dt);
        launchLeft = Max(0, launchLeft - dt);
        if (Distance(vx, vy) <= 16) stillTime += dt;
        else
        {
            if (stillTime >= 1 && Has(Card.Spring)) launchLeft = 1.5f;
            stillTime = 0;
        }
    }

    static void PerkHide()
    {
        if (hidden && Has(Card.Liquid)) energy = 1;
        if (inCrate && !hidden)
        {
            if (Has(Card.Box)) cloakLeft = Max(cloakLeft, 1.2f);
            if (Path(Breed.Munchkin, 2)) cloakLeft = Max(cloakLeft, 2);
        }
        inCrate = hidden;
    }

    static void PerkFood()
    {
        if (!vanished && Has(Card.Vanish)) cloakLeft = Max(cloakLeft, 2);
        vanished = true;
        if (Has(Card.Snack)) energy = 1;
        if (Path(Breed.Ragdoll, 2)) freezeLeft = Max(freezeLeft, 1);
    }

    static void PerkCup()
    {
        if (Has(Card.Demolition)) value += 200;
        if (Path(Breed.Cow, 1)) value += 300;
        if (Path(Breed.Cow, 2)) freezeLeft = Max(freezeLeft, 3);
    }

    static void PerkMeow()
    {
        if (Path(Breed.Siamese, 1)) sprintLeft = Max(sprintLeft, 2);
        if (Path(Breed.Siamese, 2)) freezeLeft = Max(freezeLeft, 1.5f);
    }

    static bool Rescue()
    {
        if (lives == 0) return false;
        lives--;
        cloakLeft = Max(cloakLeft, 3);
        energy = 1;
        return true;
    }

    static int Skill => !On(12) ? 0 : 1 + (Has(Card.Cloak) ? 1 : 0) + (Has(Card.Freeze) ? 2 : 0);

    [JSExport]
    public static void Activate()
    {
        if (Skill == 0 || cooldown > 0 || state != 1) return;
        cooldown = Has(Card.Haste) ? 6 : 10;
        sprintLeft = Has(Card.Surge) ? 4 : 2;
        if (Has(Card.Cloak)) cloakLeft = Max(cloakLeft, 2);
        if (Has(Card.Freeze)) freezeLeft = Max(freezeLeft, 2);
    }

    static void AddPerks(List<double> data) =>
        data.AddRange([Skill, cooldown, cloakLeft, freezeLeft, lives]);
}
