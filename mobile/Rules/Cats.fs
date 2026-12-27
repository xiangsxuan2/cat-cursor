namespace Heist

type Ability =
    | MoveSpeed of float32
    | LoadPenalty of float32
    | TurnResponse of float32
    | NoiseRadius of float32
    | OwnerSight of float32
    | ExtraReach of float32
    | ExtraHide of float32

type CatStats =
    { Speed: float32
      Burden: float32
      Response: float32
      Noise: float32
      Sight: float32
      Reach: float32
      Hide: float32 }

    member cat.MoveSpeed(bag: Bag) = 296.0f * cat.Speed * bag.Speed(cat.Burden)
    member cat.SightRange = 139.0f * cat.Sight

module Cats =
    let private baseline =
        { Speed = 1.0f; Burden = 1.0f; Response = 1.0f; Noise = 1.0f
          Sight = 1.0f; Reach = 0.0f; Hide = 0.0f }

    let private apply cat ability =
        match ability with
        | MoveSpeed x -> { cat with Speed = cat.Speed * x }
        | LoadPenalty x -> { cat with Burden = cat.Burden * x }
        | TurnResponse x -> { cat with Response = cat.Response * x }
        | NoiseRadius x -> { cat with Noise = cat.Noise * x }
        | OwnerSight x -> { cat with Sight = cat.Sight * x }
        | ExtraReach x -> { cat with Reach = cat.Reach + x }
        | ExtraHide x -> { cat with Hide = cat.Hide + x }

    let Compose abilities = Array.fold apply baseline abilities

    // Same order as run.js. Compute once, outside the simulation loop.
    let private roster =
        [| Compose [| LoadPenalty 0.65f |]  // 大橘
           Compose [| OwnerSight 0.8f |]    // 黑猫
           Compose [| MoveSpeed 1.12f |]    // 狸花
           Compose [| TurnResponse 1.6f |]  // 奶牛
           Compose [| NoiseRadius 0.65f |]  // 布偶
           Compose [| ExtraReach 11.0f |]   // 三花
           Compose [| ExtraHide 14.0f |]    // 短腿
           Compose [| NoiseRadius 1.5f |] |] // 暹罗

    let Count = roster.Length
    let ForChoice index = roster[index]

    // The first six journey cards stack with a cat's innate modifiers.
    let WithPerks index (mask:int) =
        let effects =
            [| MoveSpeed 1.18f; LoadPenalty 0.5f; OwnerSight 0.75f
               ExtraReach 16f; ExtraHide 18f; NoiseRadius 0.5f |]
        effects
        |> Array.indexed
        |> Array.fold (fun cat (id,effect) ->
            if mask &&& (1 <<< id) <> 0 then apply cat effect else cat) roster[index]
