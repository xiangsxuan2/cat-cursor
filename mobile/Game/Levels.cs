// Layouts only choose positions and patrol routes. No level-specific gameplay code.
static class Levels
{
    static readonly Spec Fish = new(Art.Fish,12,1,Value:100,Weight:1);
    static readonly Spec Salmon = new(Art.Salmon,13,2,Value:250,Weight:2);
    static readonly Spec Gold = new(Art.Gold,16,4,Value:600,Weight:4);
    static readonly Spec Box = new(Art.Box,23,2,Cover:true,Shelter:true);
    static readonly Spec Table = new(Art.Table,45,Cover:true);
    static readonly Spec Cup = new(Art.Cup,10,.6f,Noise:290,Fragility:70);
    static readonly Spec Ball = new(Art.Yarn,12,.4f,Drag:1.3f);
    static readonly Spec Stool = new(Art.Stool,19,3,Cover:true,Noise:150);
    static readonly Spec Robot = new(Art.Robot,19,Motor:58,Noise:175);

    public static (List<Body> Props, List<Owner> Owners) Create(int stage)
    {
        int layout = (stage-1)%10+1;
        bool mirror = (stage-1)/10%2 != 0;
        Point2 At(int x,int y) => new(mirror ? 360-x : x,y);
        List<Body> props = [];
        List<Owner> owners = [];
        void Put(Spec spec,int x,int y) => props.Add(new(spec,At(x,y)));
        void Route(int x,int y,int a,int b) => owners.Add(new(At(x,y),At(a,b)));

        (int x,int y)[] snacks = [(82,411),(293,300),(98,245),(56,389),(46,276),
            (156,161),(303,267),(126,175),(223,167),(99,198)];
        var snack=snacks[layout-1];
        Put(Fish,snack.x,snack.y);
        (int x,int y)[] fillets = [(280,366),(309,163),(211,133),(42,273),(120,212),(45,106)];
        var fillet=fillets[Math.Max(0,layout-5)];
        Put(Salmon,fillet.x,fillet.y);
        Put(Gold,287,104);
        Put(Fish,70,156);
        Put(Salmon,182,195);
        int aisle=layout switch {4=>105, 7=>346, 9=>310, 10=>330, _=>260};
        Route(aisle>=300 ? 132 : 64,aisle,296,aisle);
        if (layout>=2) Put(Box,85,320);
        if (layout>=3) Put(Cup,248,336);
        if (layout>=4) { Put(Ball,130,370); Put(Cup,130,295); }
        if (layout>=5) Put(Table,185,267);
        if (layout>=6) { Put(Stool,271,209); Put(Cup,48,218); }
        if (layout>=7) Put(Box,214,410);
        if (layout>=8) Route(304,147,122,112);
        if (layout>=9) Put(Robot,48,382);
        if (layout==10) { Put(Gold,225,100); Put(Ball,311,296); Put(Cup,165,130); }
        return (props,owners);
    }
}
