using Heist;

sealed class Swipe(Run run) : Interaction<Body>
{
    public readonly List<int> Cargo = new();
    public override Prop Describe(Body b) =>
        new(b.Position,b.Radius,b.Active,b.Spec.Shelter,b.Spec.Value>0,b.Taken);

    public override bool ClearPath(Point2 from,Point2 to,List<Body> props) =>
        FloorPlan.Clear(from,to,props);

    public override void Take(Body b)
    {
        if (b.Active && run.TryTake(b.Spec.Value,b.Spec.Weight,b.Spec.Art==Art.Gold))
        {
            b.Taken=true;
            Cargo.Add(b.Spec.Value);
        }
    }
}
