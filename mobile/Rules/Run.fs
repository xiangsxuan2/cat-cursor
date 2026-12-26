namespace Heist

// Stable numeric values used by frame.js and run.js.
type Phase =
    | Ready = 0
    | Playing = 1
    | Home = 2
    | Caught = 3
    | Banked = 4

[<Struct>]
type Bag =
    { Value: int
      Weight: int }
    static member Empty = { Value = 0; Weight = 0 }
    member bag.Speed(burden: float32) =
        max 0.36f (1.0f - 0.055f * float32 bag.Weight * burden)

module Pickup =
    [<Literal>]
    let Contact = 0.12f
    [<Literal>]
    let Duration = 0.45f

    let CanStart gap reach = gap <= 27.0f + reach
    // A swipe already in flight tolerates some movement.
    let CanFinish distance radius reach = distance <= radius + 40.0f + reach

type private State =
    | Ready
    | Playing of deposit:int * bag:Bag
    | Home of deposit:int * remaining:bool
    | Caught of lost:int
    | Banked of reward:int

    member state.Resolve(safe, caught, remaining) =
        match state with
        | Playing (deposit, bag) when safe && bag.Value > 0 ->
            Home (deposit + bag.Value, remaining)
        | Playing (deposit, bag) when not safe && caught ->
            Caught (deposit + bag.Value)
        | _ -> state

    member state.Decide(again) =
        match state, again with
        | Home (deposit, true), true -> Playing (deposit, Bag.Empty)
        | Home (deposit, _), false -> Banked deposit
        | _ -> state

// One per kitchen. Only Playing can hold loot, so leaving it also empties the bag.
type Run() =
    let mutable state = Ready

    static member Safe(distance: float32) = distance <= 42.0f
    member _.Phase =
        match state with
        | Ready -> Phase.Ready
        | Playing _ -> Phase.Playing
        | Home _ -> Phase.Home
        | Caught _ -> Phase.Caught
        | Banked _ -> Phase.Banked
    member _.Bag = match state with Playing (_, bag) -> bag | _ -> Bag.Empty
    member _.Deposit =
        match state with
        | Playing (amount, _) | Home (amount, _) | Banked amount -> amount
        | _ -> 0
    member _.Lost = match state with Caught amount -> amount | _ -> 0
    member _.More = match state with Home (_, remaining) -> remaining | _ -> false

    member _.Start() =
        match state with
        | Ready -> state <- Playing (0, Bag.Empty)
        | _ -> ()

    member _.TryTake(value, weight) =
        match state with
        | Playing (deposit, bag) when value > 0 ->
            state <- Playing (deposit, { Value = bag.Value + value; Weight = bag.Weight + weight })
            true
        | _ -> false

    member _.Resolve(safe, caught, remaining) =
        state <- state.Resolve(safe, caught, remaining)

    member _.Decide(again) =
        state <- state.Decide(again)
