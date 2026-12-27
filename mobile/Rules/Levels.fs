namespace Heist

open System.Numerics

// These IDs also select the drawing in play.js.
type Art =
    | Fish = 0
    | Salmon = 1
    | Gold = 2
    | Box = 3
    | Cup = 4
    | Table = 5
    | Stool = 6
    | Bell = 7
    | Switch = 8
    | Robot = 9

type Difficulty =
    | Normal = 0
    | Easy = 1
    | Hard = 2

module DifficultyRules =
    let Settings difficulty =
        let normal = GuardSettings.Standard
        match difficulty with
        | Difficulty.Easy ->
            { normal with PatrolSpeed = 45f; ChaseSpeed = 145f; SearchTime = 1.5f }
        | Difficulty.Hard ->
            { normal with PatrolSpeed = 68f; ChaseSpeed = 205f; SearchTime = 4f }
        | _ -> normal

type Placement = { Kind: Art; Position: Vector2 }
type Route = { Start: Vector2; Finish: Vector2 }
type Layout = { Items: Placement array; Routes: Route array }

module Kitchens =
    let private at kind (x:int,y:int) =
        { Kind = kind; Position = Vector2(float32 x, float32 y) }

    let private box = [at Art.Box (85,320)]
    let private cup = box @ [at Art.Cup (248,336)]
    let private pair = cup @ [at Art.Cup (130,295)]
    let private table = pair @ [at Art.Table (185,267)]
    let private stool = table @ [at Art.Stool (271,209); at Art.Cup (48,218)]
    let private full = stool @ [at Art.Box (214,410)]
    let private bonus = full @ [at Art.Gold (225,100); at Art.Cup (165,130)]

    let private patrol x y =
        { Start = Vector2(x,y); Finish = Vector2(296f,y) }
    let private cross = { Start = Vector2(304f,147f); Finish = Vector2(122f,112f) }
    let private basic = [| patrol 64f 260f |]

    let private layout fish salmon extras routes =
        let food =
            [ at Art.Fish fish; at Art.Salmon salmon; at Art.Gold (287,104)
              at Art.Fish (70,156); at Art.Salmon (182,195) ]
        { Items = Array.ofList (food @ extras); Routes = routes }

    let private layouts =
        [| layout (82,411)  (280,366) [] basic
           layout (293,300) (280,366) box basic
           layout (98,245)  (280,366) cup basic
           layout (56,389)  (280,366) pair [| patrol 64f 105f |]
           layout (46,276)  (280,366) table basic
           layout (156,161) (309,163) stool basic
           layout (303,267) (211,133) full [| patrol 132f 346f |]
           layout (126,175) (42,273)  full [| basic[0]; cross |]
           layout (223,167) (120,212) full [| patrol 132f 310f; cross |]
           layout (99,198)  (45,106)  bonus [| patrol 132f 330f; cross |] |]

    let private mirror layout =
        let flip (p: Vector2) = Vector2(360f - p.X, p.Y)
        { Items = layout.Items |> Array.map (fun p -> { p with Position = flip p.Position })
          Routes = layout.Routes |> Array.map (fun r -> { Start = flip r.Start; Finish = flip r.Finish }) }

    let private cycle = Array.append layouts (Array.map mirror layouts)
    let Count = cycle.Length
    let ForStage stage = cycle[(stage - 1) % Count]
