namespace Heist

open System.Numerics

module Pickup =
    [<Literal>]
    let Contact = 0.12f
    [<Literal>]
    let Duration = 0.45f

    let CanStart gap reach = gap <= 27.0f + reach
    // A swipe already in flight tolerates some movement.
    let CanFinish distance radius reach = distance <= radius + 40.0f + reach

[<Struct>]
type Prop =
    { Position: Vector2
      Radius: float32
      Active: bool
      Shelter: bool
      Food: bool
      Taken: bool }

[<Struct>]
type Intent<'T> =
    { Shelter: 'T
      Collecting: bool }

// Resolve hiding before perception. Advance the paw only after capture and home checks.
[<AbstractClass>]
type Interaction<'T when 'T : null>() =
    let mutable paw: 'T = null
    let mutable progress = 0.0f

    abstract Describe: 'T -> Prop
    abstract ClearPath: Vector2 * Vector2 * ResizeArray<'T> -> bool
    abstract Take: 'T -> unit

    member _.Paw = paw
    member _.Progress = progress

    member this.Plan(cat, target: System.Nullable<Vector2>, props: ResizeArray<'T>, hide) =
        if target.HasValue then
            { Shelter = null; Collecting = Vector2.Distance(target.Value, cat) < 24.0f }
        else
            let mutable shelter = null
            let mutable i = 0
            while isNull shelter && i < props.Count do
                let item = this.Describe props[i]
                if item.Active && item.Shelter &&
                   Vector2.Distance(item.Position, cat) <= item.Radius + 23.0f + hide then
                    shelter <- props[i]
                i <- i + 1
            { Shelter = shelter; Collecting = isNull shelter }

    member private this.Nearest(cat, props: ResizeArray<'T>, reach) =
        let mutable best = null
        let mutable closest = System.Single.MaxValue
        for body in props do
            let item = this.Describe body
            if item.Active && item.Food then
                let gap = Vector2.Distance(item.Position, cat) - item.Radius
                if gap < closest && Pickup.CanStart gap reach &&
                   this.ClearPath(cat, item.Position, props) then
                    best <- body
                    closest <- gap
        best

    member this.Tick(dt, cat, props, reach, collecting) =
        // Hiding or moving blocks a new swipe but never cancels one already in flight.
        if not (isNull paw) then
            progress <- progress + dt
            let item = this.Describe paw
            if not item.Taken && progress >= Pickup.Contact then
                if Pickup.CanFinish (Vector2.Distance(cat, item.Position)) item.Radius reach &&
                   this.ClearPath(cat, item.Position, props) then
                    this.Take paw
                else
                    paw <- null
            if progress >= Pickup.Duration then paw <- null

        if isNull paw && collecting then
            paw <- this.Nearest(cat, props, reach)
            progress <- 0.0f
            not (isNull paw)
        else false

    member _.Clear() =
        paw <- null
        progress <- 0.0f
