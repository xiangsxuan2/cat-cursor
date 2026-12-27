using Heist;
using static Heist.Art;

public static class HouseTests
{
    static readonly Point2 Left=new(23,385), Right=new(337,385);

    static void Check(bool ok,string message)
    {
        if(!ok) throw new InvalidOperationException("Adventure: "+message);
    }

    static void Play(Kitchen game,Point2? light,int ticks)
    {
        for(int i=0;i<ticks;i++) game.Tick(.01f,light);
    }

    static Body Find(House house,Art art) => house.Current.Props.Single(b=>b.Spec.Art==art);

    static void ReleaseAndHide()
    {
        const int mask=1<<11;
        var house=new House(1,Difficulty.Normal,0,mask,9);
        var game=new Kitchen(0,1,house:house,mask:mask);
        var guard=house.Current.Owners.Single();
        Play(game,FloorPlan.Nest,1);
        var start=guard.Position;
        Play(game,null,100);
        Check(house.Scale==.1f && Math.Abs(Point2.Distance(guard.Position,start)-5.4f)<.1f,
            "releasing slows the actual patrol to one tenth");
        Play(game,Find(house,Box).Position,110);
        start=guard.Position;
        Play(game,null,50);
        Check(house.Scale==1 && Math.Abs(Point2.Distance(guard.Position,start)-27)<.1f,
            "wait at full speed while hidden");
        Check(!house.Invisible,"leaving cover perk triggered too early");
        Play(game,FloorPlan.Nest,1);
        Check(house.Invisible,"leaving cover grants immunity");
        Play(game,FloorPlan.Nest,210);
        Check(!house.Invisible,"temporary immunity expired");
    }

    static void BellAndRoundTrip()
    {
        var house=new House(2,Difficulty.Normal,0,0,9);
        var game=new Kitchen(0,2,house:house);
        var home=house.Current;
        var snack=Find(house,Fish);
        Play(game,snack.Position,170);
        Play(game,FloorPlan.Nest,180);
        Check(snack.Taken && !house.Acquired && game.Session.Deposit==snack.Spec.Value &&
            game.Session.Phase==Phase.Playing,"snack alone cannot end the mission");

        var bell=Find(house,Bell);
        Play(game,bell.Position,20);
        Check(bell.Charge>0 && bell.Cooldown==0,"brief aim should not trigger the bell");
        Play(game,null,1);
        Check(bell.Charge==0,"releasing cancels a partial charge");
        Play(game,bell.Position,40);
        Check(home.Hearing.Origin==bell.Position && bell.Cooldown>0,"local bell rang");
        Play(game,Right,80);
        Check(house.Index==1 && house.Current.Owners.Any(g=>g.Mode==Watch.Investigate),
            "neighboring owner responds to bell while off screen");
        var frame=game.Frame();
        Check(frame[6]==45 && frame[7]==385,"held laser at previous exit does not pull cat across new room");

        var lure=Find(house,Bell);
        Play(game,lure.Position,160);
        Check(house.Current.Owners.Any(g=>g.Goal==lure.Position),"local owner investigates the new bell");
        var prize=Find(house,Salmon);
        Point2 corner=new(prize.Position.X,385);
        Play(game,corner,105);
        Play(game,prize.Position,115);
        Check(house.Acquired && !house.More && game.Session.Bag.Value==prize.Spec.Value,"collect the prize");
        Play(game,corner,105);
        Play(game,Left,110);
        Check(house.Current==home && snack.Taken && game.Session.Bag.Value==prize.Spec.Value,
            "return through the door with inventory and room state intact");
        Play(game,FloorPlan.Nest,100);
        Check(game.Session.Phase==Phase.Home && game.Session.Deposit==snack.Spec.Value+prize.Spec.Value,
            "bank both trips at the original nest");
    }

    static void Machines()
    {
        const int mask=(1<<7)|(1<<8);
        var house=new House(3,Difficulty.Normal,0,mask,9);
        var game=new Kitchen(0,3,house:house,mask:mask);
        Play(game,Find(house,Switch).Position,20);
        Check(house.Sight(100)==42,"fast laser triggers the switch in under 0.2 s");
        Play(game,FloorPlan.Nest,610);
        Check(house.Sight(100)==42,"long night outlasts standard blackout");
        Play(game,FloorPlan.Nest,600);
        Check(house.Sight(100)==100,"lights return after twelve seconds");

        house=new House(4,Difficulty.Normal,0,0,9);
        game=new Kitchen(0,4,house:house);
        var room=house.Current;
        var robot=Find(house,Robot);
        var cup=Find(house,Cup);
        var launch=robot.Position;
        Play(game,launch,70);
        Check(robot.Position.X>launch.X && !cup.Broken,"robot started before cup broke");
        Check(game.Frame()[7]==FloorPlan.Nest.Y,"robot driving away doesn't pull the waiting cat");
        Play(game,Right,70);
        Check(house.Index==1,"leave the cleaner running in the previous room");
        for(int i=0;i<150 && !cup.Broken;i++) game.Tick(.01f,new(65,410));
        Check(cup.Broken && room.Hearing.Origin==cup.Position && room.Owners.Any(g=>g.Mode==Watch.Investigate),
            "off-screen robot collision breaks cup and attracts the owner");
    }

    static void PerksAndDoors()
    {
        for(int i=0;i<Cats.Count;i++)
        {
            var cat=Cats.ForChoice(i);
            var boosted=Cats.WithPerks(i,63);
            Check(boosted.Speed==cat.Speed*1.18f && boosted.Burden==cat.Burden*.5f &&
                boosted.Sight==cat.Sight*.75f && boosted.Noise==cat.Noise*.5f &&
                boosted.Reach==cat.Reach+16 && boosted.Hide==cat.Hide+18 &&
                boosted.Response==cat.Response,"cards combine with innate ability for cat "+i);
        }
        var house=new House(3,Difficulty.Normal,0,(1<<6)|(1<<9)|(1<<10),1);
        Point2? aim=null;
        Check(house.Advance(1,ref aim,false)==.025f,"last life and slow-motion card stack");
        Check(house.Dodge() && !house.Dodge(),"one dodge per room");
        var catAtDoor=new Movement{Position=Left};
        Check(!house.Cross(catAtDoor,Left),"no exit before the first room");
        catAtDoor.Position=Right;
        Check(!house.Cross(catAtDoor,null) && !house.Cross(catAtDoor,Left),"crossing requires matching laser");
        Check(house.Cross(catAtDoor,Right) && house.Dodge(),"second room has its own dodge");
        var prize=Find(house,Gold);
        house.Looted();
        aim=FloorPlan.Nest;
        house.Advance(.01f,ref aim,false);
        Check(house.Sight(100)==42 && house.Current.Hearing.Listen(prize.Position)==prize.Position,
            "gold pickup blackout and clatter coexist");
        house.Advance(.01f,ref aim,false);
        Check(house.Current.Hearing.Listen(prize.Position)==null,"gold alarm rings only once");
        catAtDoor.Position=Left;
        Check(house.Cross(catAtDoor,Left) && !house.Dodge(),"revisiting does not restore dodge");
    }

    static void Talents()
    {
        // Both sides of the same piece of furniture are reachable, but the
        // route and the resulting state depend on which cat entered the room.
        foreach(var breed in Enum.GetValues<Breed>())
        {
            var house=new House(5,Difficulty.Normal,0,0,9);
            var game=new Kitchen((int)breed,5,house:house);
            var room=house.Current;
            room.Owners.Clear();
            var stool=Find(house,Stool);
            var start=stool.Position;
            var table=Find(house,Table);
            Play(game,new(106,355),100);
            Play(game,new(106,263),100);
            var y=game.Frame()[7];
            Check((Math.Abs(y-263)<1)==(breed is Breed.Orange or Breed.Munchkin or Breed.Cow),
                $"stool path {breed}, stopped at {y}");
            Check(stool.Broken==(breed==Breed.Cow),"stool break "+breed);
            Check((stool.Position!=start)==(breed==Breed.Orange),"stool push "+breed);
            Check(house.Pass(table,table.Position,60)==(breed==Breed.Tabby),"table vault "+breed);
            Check(house.Charm()==(breed==Breed.Ragdoll) && !house.Charm(),"charm once "+breed);
        }
        var calico=new House(1,Difficulty.Normal,0,0,9);
        var game1=new Kitchen(5,1,house:calico);
        var box=Find(calico,Box);
        Play(game1,box.Position,115);
        Play(game1,new(275,413),60);
        Play(game1,box.Position,60);
        Check(game1.Session.Bag.Value==100 && !calico.Acquired,"one bonus per room");
        var black=new House(3,Difficulty.Normal,0,0,9);
        var game2=new Kitchen(1,3,house:black);
        Play(game2,Find(black,Switch).Position,40);
        Check(black.Invisible,"black cat vanishes in darkness");
        Play(game2,FloorPlan.Nest,610);
        Check(!black.Invisible,"black cat becomes visible again");
        var singer=new House(4,Difficulty.Normal,0,0,9);
        var game3=new Kitchen(7,4,house:singer);
        var cup=Find(singer,Cup);
        Play(game3,cup.Position,40);
        Check(!cup.Broken && singer.Current.Hearing.Origin==cup.Position,"remote sound preserves the cup");
        var patrol=singer.Current.Owners.Single();
        var near=patrol.Position+new Point2(40,0);
        singer.Sprint(near,1);
        Check(singer.Current.Hearing.Origin==near,"sprinting within earshot makes noise");
    }

    public static void Run()
    {
        ReleaseAndHide();
        BellAndRoundTrip();
        Machines();
        PerksAndDoors();
        Talents();
    }
}
