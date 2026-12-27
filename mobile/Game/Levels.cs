using Heist;

static class Levels
{
    static readonly Spec Fish = new(Art.Fish,12,Value:100,Weight:1);
    static readonly Spec Salmon = new(Art.Salmon,13,Value:250,Weight:2);
    static readonly Spec Gold = new(Art.Gold,16,Value:600,Weight:4);
    static readonly Spec Box = new(Art.Box,23,Cover:true,Shelter:true);
    static readonly Spec Table = new(Art.Table,45,Cover:true);
    static readonly Spec Cup = new(Art.Cup,10,Noise:290,Breakable:true);
    static readonly Spec Stool = new(Art.Stool,19,Cover:true,Noise:150);

    public static Spec Lookup(Art art) => art switch
    {
        Art.Fish => Fish, Art.Salmon => Salmon, Art.Gold => Gold,
        Art.Box => Box, Art.Table => Table, Art.Cup => Cup, Art.Stool => Stool,
        Art.Bell => new(art,13), Art.Switch => new(art,13), Art.Robot => new(art,16),
        _ => throw new ArgumentOutOfRangeException(nameof(art))
    };

    public static (List<Body> Props, List<Owner> Owners) Create(int stage,Difficulty difficulty=Difficulty.Normal)
    {
        var layout=Kitchens.ForStage(stage);
        var settings=DifficultyRules.Settings(difficulty);
        List<Body> props=[];
        List<Owner> owners=[];
        foreach(var item in layout.Items) props.Add(new(Lookup(item.Kind),item.Position));
        foreach(var route in layout.Routes) owners.Add(new(route.Start,route.Finish,settings));
        return (props,owners);
    }
}
