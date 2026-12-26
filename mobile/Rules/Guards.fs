namespace Heist

open System
open System.Numerics

// Numeric values are shared with the owner icons and chase music.
type Watch =
    | Patrol = 0
    | Investigate = 1
    | Chase = 2
    | Search = 3

[<Struct>]
type Noise = { Position: Vector2; Radius: float32 }

module Perception =
    let Listen listener (sounds: ResizeArray<Noise>) =
        let mutable best = Nullable<Vector2>()
        let mutable strength = 0.0f
        for sound in sounds do
            let margin = sound.Radius - Vector2.Distance(listener, sound.Position)
            if margin > strength then
                strength <- margin
                best <- Nullable sound.Position
        best

type GuardSettings =
    { PatrolSpeed: float32
      ChaseSpeed: float32
      SeekSpeed: float32
      SearchTime: float32
      InvestigateTime: float32 }
    static member Standard =
        { PatrolSpeed = 54f; ChaseSpeed = 173f; SeekSpeed = 107f
          SearchTime = 2.4f; InvestigateTime = 4f }

type GuardAction =
    | Move = 0
    | Scan = 1
    | Capture = 2

type Guard(first, second, settings: GuardSettings) =
    let mutable reverse = false
    let mutable mode = Watch.Patrol
    let mutable goal = second
    let mutable timer = 0.0f
    let waypoint () = if reverse then first else second

    member _.Mode = mode
    member _.Goal = goal
    member _.Speed =
        match mode with
        | Watch.Patrol -> settings.PatrolSpeed
        | Watch.Chase -> settings.ChaseSpeed
        | _ -> settings.SeekSpeed

    member _.Decide(dt, position, visible: Nullable<Vector2>, noise: Nullable<Vector2>) =
        timer <- timer - dt
        if visible.HasValue then
            mode <- Watch.Chase
            goal <- visible.Value
        elif noise.HasValue then
            mode <- Watch.Investigate
            goal <- noise.Value
            timer <- settings.InvestigateTime
        elif mode = Watch.Chase then
            // Keep the last visible position even if the cat moves behind cover.
            mode <- Watch.Search
            timer <- settings.SearchTime

        if (mode = Watch.Search || mode = Watch.Investigate) && timer <= 0f then
            mode <- Watch.Patrol
            goal <- waypoint ()

        let distance = Vector2.Distance(position, goal)
        if mode = Watch.Chase && distance < 26f then GuardAction.Capture
        elif distance >= 7f then GuardAction.Move
        elif mode <> Watch.Patrol then GuardAction.Scan
        else
            reverse <- not reverse
            goal <- waypoint ()
            GuardAction.Move
