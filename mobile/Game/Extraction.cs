enum Phase { Ready, Playing, Home, Caught, Banked }

sealed class Extraction
{
    public Phase State { get; private set; }
    public int Deposit { get; private set; }
    public int Lost { get; private set; }
    public bool More { get; private set; }
    public static bool Safe(Point2 p) => Point2.Distance(p,FloorPlan.Nest)<=42;
    public void Start()
    {
        if (State==Phase.Ready) State=Phase.Playing;
    }
    public void Resolve(bool safe,bool caught,Carry bag,bool remaining)
    {
        if (State!=Phase.Playing) return;
        if (safe && bag.Value>0)
        {
            Deposit += bag.Value;
            bag.Clear();
            More = remaining;
            State = Phase.Home;
        }
        else if (!safe && caught)
        {
            Lost = Deposit+bag.Value;
            Deposit = 0;
            bag.Clear();
            State = Phase.Caught;
        }
    }
    public void Decide(bool again)
    {
        if (State!=Phase.Home || (again && !More)) return;
        State = again ? Phase.Playing : Phase.Banked;
        More = false;
    }
}
