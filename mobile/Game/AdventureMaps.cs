using Heist;
using static Heist.Art;

static class AdventureMaps
{
    record Room((Art Kind,int X,int Y)[] Items, params (int X,int Y,int ToX,int ToY)[] Patrols);
    record Mission(Art Prize, Room[] Rooms);

    // Each row is one room, from the nest on the left to the prize on the right.
    // A robot has a clear horizontal lane and a cup to its right.
    static readonly Mission[] Campaign =
    [
        // The fish is a straight run. Only the extra salmon crosses the patrol.
        new(Fish, [
            new([(Fish,149,297),(Table,118,214),(Box,277,319),(Salmon,288,112)], (56,135,225,135))
        ]),
        // Lure the dining room owner from the safety of the first room.
        new(Salmon, [
            new([(Bell,248,261),(Box,93,278),(Table,161,152),(Fish,280,118)]),
            new([(Salmon,258,186),(Box,110,299),(Table,159,162),(Bell,63,125)], (295,241,135,241))
        ]),
        // Turn out the lights before cutting across the vertical patrol.
        new(Gold, [
            new([(Switch,78,270),(Table,155,178),(Fish,268,115),(Bell,260,282),(Box,157,349)], (118,258,218,258)),
            new([(Gold,247,136),(Switch,127,355),(Table,151,223),(Box,259,304),(Cup,62,194),(Salmon,56,106)], (236,193,236,254))
        ]),
        // The cleaner can distract a guard while the cat is still behind cover.
        new(Fish, [
            new([(Robot,65,210),(Cup,226,210),(Salmon,275,111),(Box,132,309)], (102,155,242,155)),
            new([(Bell,54,160),(Table,177,321),(Salmon,120,98),(Box,280,164),(Cup,231,235)], (60,231,288,231)),
            new([(Fish,255,128),(Robot,64,233),(Cup,164,233),(Box,120,310),(Switch,280,340),(Table,121,142)], (242,302,242,180))
        ]),
        // A noisy shortcut between the stools, or a detour around the table.
        new(Salmon, [
            new([(Table,202,195),(Bell,92,156),(Stool,106,285),(Box,262,305),(Fish,291,106)], (151,290,208,290)),
            new([(Table,180,345),(Stool,86,222),(Stool,274,222),(Cup,145,253),(Switch,290,131),(Gold,66,114)], (185,146,185,261)),
            new([(Salmon,98,124),(Box,62,249),(Table,228,232),(Bell,293,113),(Stool,182,341),(Cup,127,193)], (144,312,144,115))
        ]),
        // One bell can draw the patrols on both sides of the middle room.
        new(Gold, [
            new([(Robot,81,191),(Cup,274,191),(Salmon,173,107),(Table,113,303),(Box,262,284)], (204,310,204,150)),
            new([(Bell,180,111),(Table,91,236),(Table,269,236),(Box,178,329),(Fish,280,466)], (62,161,295,161)),
            new([(Gold,270,154),(Table,176,217),(Box,68,288),(Switch,255,373),(Fish,54,105),(Cup,262,288)], (77,139,219,139),(286,310,155,310))
        ]),
        // Alternate between hiding places on opposite sides of the gallery.
        new(Salmon, [
            new([(Switch,80,138),(Stool,124,284),(Table,254,207),(Box,209,355),(Fish,175,111)], (192,290,192,163)),
            new([(Box,89,182),(Box,283,320),(Robot,63,251),(Cup,202,251),(Gold,268,127),(Table,166,392)], (167,113,167,280)),
            new([(Salmon,185,111),(Stool,73,155),(Stool,284,155),(Table,179,276),(Box,246,366),(Bell,64,295)], (73,211,288,211),(115,352,115,246))
        ]),
        // The two patrols guard different routes around the central island.
        new(Fish, [
            new([(Table,151,182),(Box,265,127),(Bell,239,260),(Stool,80,313),(Salmon,56,135)], (132,314,236,314)),
            new([(Table,180,307),(Box,102,166),(Box,270,170),(Switch,76,480),(Cup,123,407),(Salmon,224,107)], (83,210,83,282),(273,291,273,215)),
            new([(Fish,275,120),(Robot,76,189),(Cup,144,189),(Table,227,300),(Box,108,329),(Bell,58,105),(Stool,150,108)], (89,231,284,231),(298,290,298,169))
        ]),
        // Mix the three distractions on the outward journey and the escape.
        new(Gold, [
            new([(Table,133,221),(Robot,65,305),(Cup,160,305),(Box,260,194),(Bell,73,119),(Salmon,204,102)], (206,297,206,162)),
            new([(Table,108,245),(Table,251,317),(Switch,106,458),(Bell,254,133),(Box,157,128),(Cup,185,289),(Fish,194,441)], (63,172,296,172),(181,326,181,212)),
            new([(Gold,193,114),(Table,123,220),(Box,279,192),(Robot,65,297),(Cup,264,297),(Stool,172,377),(Switch,272,448),(Bell,57,132)], (219,154,219,312),(65,334,295,334))
        ])
    ];

    public static int Count(int stage) => Campaign[stage-1].Rooms.Length;
    public static Art Target(int stage) => Campaign[stage-1].Prize;

    public static (List<Body> Props,List<Owner> Owners) Create(int stage,int room,int seed,Difficulty difficulty)
    {
        // Compose rooms independently so revisiting a room never depends on visit order.
        // Keep the tutorials intact and remix the three-room missions by room role.
        var random = seed==0 ? null : new Random(unchecked(seed*397 + stage*31 + room));
        var source=Campaign[(stage>=4 && random!=null ? random.Next(4,Campaign.Length+1) : stage)-1];
        var layout=source.Rooms[room];
        bool mirror=random?.Next(2)==1;
        int dx=random?.Next(-12,13) ?? 0, dy=random?.Next(-12,13) ?? 0;
        Point2 Place(int x,int y) => new((mirror ? 360-x : x)+dx,y+dy);

        List<Body> props=[];
        List<Owner> owners=[];
        var prize=Target(stage);
        var robotY=layout.Items.FirstOrDefault(p=>p.Kind==Robot).Y;
        foreach(var (kind,x,y) in layout.Items)
        {
            // Swap both ways so a remixed snack cannot become a second objective.
            var art=kind==source.Prize ? prize : kind==prize ? source.Prize : kind;
            // Exchange the two ends of the mirrored lane to keep travel rightward.
            if(mirror && y==robotY && art is Robot or Cup) art=art==Robot ? Cup : Robot;
            props.Add(new(Levels.Lookup(art),Place(x,y)));
        }
        var settings=DifficultyRules.Settings(difficulty);
        foreach(var (x,y,toX,toY) in layout.Patrols)
        {
            var start=Place(x,y);
            var end=Place(toX,toY);
            if(random?.Next(2)==1) (start,end)=(end,start);
            owners.Add(new(start,end,settings));
        }
        return (props,owners);
    }
}
