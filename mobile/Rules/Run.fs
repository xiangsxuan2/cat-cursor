namespace Heist

// Stable numeric values used by frame.js and run.js.
type Phase =
    | Ready = 0
    | Playing = 1
    | Home = 2
    | Caught = 3
    | Banked = 4
    | TimedOut = 5
    | Spotted = 6

type Mode =
    | Classic = 0
    | Timed = 1
    | Clear = 2
    | Stealth = 3
    | Gold = 4
    | Endless = 5
    | Daily = 6

module Objectives =
    let Quota mode stage =
        match mode with
        | Mode.Endless -> 100 + 50 * min 10 (stage - 1)
        | Mode.Daily -> 600
        | _ -> 0

[<Struct>]
type Bag =
    { Value: int
      Weight: int }
    static member Empty = { Value = 0; Weight = 0 }
    member bag.Speed(burden: float32) =
        max 0.36f (1.0f - 0.055f * float32 bag.Weight * burden)

type private State =
    | Ready
    | Playing of deposit:int * bag:Bag
    | Home of deposit:int * remaining:bool
    | Failed of reason:Phase * lost:int
    | Banked of reward:int

    member state.Resolve(safe, caught, remaining) =
        match state with
        | Playing (deposit, bag) when safe && bag.Value > 0 ->
            Home (deposit + bag.Value, remaining)
        | Playing (deposit, bag) when not safe && caught ->
            Failed (Phase.Caught, deposit + bag.Value)
        | _ -> state

    member state.Decide(again) =
        match state, again with
        | Home (deposit, true), true -> Playing (deposit, Bag.Empty)
        | Home (deposit, _), false -> Banked deposit
        | _ -> state

// One per kitchen. Only Playing can hold loot, so leaving it also empties the bag.
type Run(mode: Mode, stage: int) =
    let mutable state = Ready
    let mutable seconds = 60.0
    let mutable hasGold = false
    let quota = Objectives.Quota mode stage

    new() = Run(Mode.Classic, 1)

    member _.Seconds = seconds
    member _.Quota = quota
    member _.CanBank =
        match state with
        | Home (deposit, remaining) ->
            match mode with
            | Mode.Clear -> not remaining
            | Mode.Gold -> hasGold
            | _ -> deposit >= quota
        | _ -> false

    static member Safe(distance: float32) = distance <= 42.0f
    member _.Phase =
        match state with
        | Ready -> Phase.Ready
        | Playing _ -> Phase.Playing
        | Home _ -> Phase.Home
        | Failed (reason, _) -> reason
        | Banked _ -> Phase.Banked
    member _.Bag = match state with Playing (_, bag) -> bag | _ -> Bag.Empty
    member _.Deposit =
        match state with
        | Playing (amount, _) | Home (amount, _) | Banked amount -> amount
        | _ -> 0
    member _.Lost = match state with Failed (_, amount) -> amount | _ -> 0
    member _.More = match state with Home (_, remaining) -> remaining | _ -> false

    member _.Start() =
        match state with
        | Ready -> state <- Playing (0, Bag.Empty)
        | _ -> ()

    member this.TryTake(value, weight) = this.TryTake(value, weight, false)

    member _.TryTake(value, weight, gold) =
        match state with
        | Playing (deposit, bag) when value > 0 ->
            hasGold <- hasGold || gold
            state <- Playing (deposit, { Value = bag.Value + value; Weight = bag.Weight + weight })
            true
        | _ -> false

    member _.Resolve(safe, caught, remaining) =
        state <- state.Resolve(safe, caught, remaining)

    // Only simulation time counts. Dialogs, Ready and Home never spend the timer.
    member _.Advance(dt: float32, seen) =
        match state with
        | Playing (deposit, bag) ->
            if mode = Mode.Timed then
                seconds <- max 0.0 (seconds - float dt)
                if seconds <= 0.0 then state <- Failed (Phase.TimedOut, deposit + bag.Value)
            elif mode = Mode.Stealth && seen then
                state <- Failed (Phase.Spotted, deposit + bag.Value)
        | _ -> ()

    member this.Decide(again) =
        if again || this.CanBank then state <- state.Decide(again)
