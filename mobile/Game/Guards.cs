using static System.MathF;

public partial class Game
{
    enum Watch { Patrol, Inspect, Chase, Charmed }
    static Watch watch;
    static float ownerX, ownerY, angle, goalX, goalY, timer, noise, nx, ny;
    static bool forgiven;

    [Flags]
    enum Rule { LongSight = 1, QuickFeet = 2, ThinWalls = 4, Restless = 8, Storm = 16 }
    enum Challenge { None, Hound, Torch, Scanner, Sleepless, Sprint, Duo }
    static Rule rules;
    static Challenge challenge;
    static float alert, quietTime, nextStepNoise, nextTurn, nextScan, scanAngle;
    static bool scanning;

    sealed class Sentry
    {
        public float X, Y, Facing, ChaseTime, ListenTime, TargetX, TargetY;
        public bool Active => X >= 0;
        public bool Right;

        public void Reset(bool active, float px, float py)
        {
            X = active ? px : -1;
            Y = py;
            Facing = PI;
            Right = false;
            ChaseTime = ListenTime = 0;
        }
    }

    static readonly Sentry second = new(), dog = new();
    static bool Pursued => watch == Watch.Chase || second.ChaseTime > 0 || dog.ChaseTime > 0;
    static bool Camera => On(Feature.Camera) && level >= 6;
    static bool HasRule(Rule r) => (rules & r) != 0;
    static bool Storm => HasRule(Rule.Storm) && elapsed % 6 < 2;
    static int Smart => On(Feature.Smart) && On(Feature.Owner) ? level : 0;
    static float Range => (challenge == Challenge.Torch ? 211 : 128)
        * (HasRule(Rule.LongSight) ? 1.25f : 1) * (1 + alert * .002f) * perks.Detection;
    static float HalfAngle => challenge == Challenge.Torch ? .38f : .57f;
    static float Scent => (challenge == Challenge.Hound ? 91 : 61) * perks.Detection;
    const float CameraX = 181, CameraY = 72;
    static float ScanRange => (challenge == Challenge.Scanner ? 259 : 202) * perks.Detection;
    static float ScanWidth => challenge == Challenge.Scanner ? .37f : .26f;
    // Reserve room for alert, rules and challenges even in very late kitchens.
    // The four bonuses together approach, but cannot exceed, 50%.
    static float SpeedFactor => 1 + .26f * Max(0, Smart - 1) / (Smart + 9f) + alert * .001f
        + (HasRule(Rule.QuickFeet) ? .06f : 0) + (challenge == Challenge.Sprint ? .08f : 0);
    static bool Concealed => hidden || perks.Safe || (Talent(Breed.Black) && y-22 < 130 && !sun &&
        !(On(Feature.Laser) && Near(LaserX,LaserY,38)));

    static void SetupGuards()
    {
        ownerX = 79; ownerY = 239;
        angle = timer = nx = ny = noise = 0;
        goalX = 288; goalY = 239;
        watch = Watch.Patrol;
        forgiven = false;
        alert = quietTime = nextStepNoise = nextScan = 0;
        scanning = false;
        scanAngle = PI/2;
        nextTurn = 3;
        second.Reset(On(Feature.Owner) && On(Feature.Dual) && level >= 5, 290, 335);
        dog.Reset(On(Feature.Dog) && level >= 4, 273, 165);
        challenge = Challenge.None;
        if (On(Feature.Special) && level % 5 == 0)
        {
            // Never reactivate an enemy the player disabled.
            challenge = (level / 5 % 6) switch
            {
                1 when dog.Active => Challenge.Hound,
                2 when On(Feature.Owner) => Challenge.Torch,
                3 when Camera => Challenge.Scanner,
                4 when On(Feature.Owner) && On(Feature.Noise) => Challenge.Sleepless,
                0 when second.Active => Challenge.Duo,
                _ when On(Feature.Owner) => Challenge.Sprint,
                _ when dog.Active => Challenge.Hound,
                _ when Camera => Challenge.Scanner,
                _ => Challenge.None
            };
        }
        rules = 0;
        if (!On(Feature.Rules) || level < 3 || !On(Feature.Owner)) return;
        List<Rule> choices = [Rule.LongSight, Rule.QuickFeet, Rule.Restless];
        if (On(Feature.Noise))
        {
            choices.Add(Rule.Storm);
            if (challenge != Challenge.Sleepless) choices.Add(Rule.ThinWalls);
        }
        for (int i = 0; i < Min(3, 1 + level/10); i++)
        {
            int pick = rng.Next(choices.Count);
            var rule = choices[pick];
            rules |= rule;
            choices.RemoveAt(pick);
        }
    }

    static void Alert(float amount)
    {
        if (!On(Feature.Alert)) return;
        alert = Math.Clamp(alert + amount, 0, 100);
        if (amount > 0) quietTime = 1.5f;
    }

    static void Investigate(float px, float py)
    {
        if (!On(Feature.Owner) || watch is Watch.Chase or Watch.Charmed) return;
        watch = Watch.Inspect;
        goalX = px; goalY = py; timer = 4;
    }

    static void Sound(float px, float py)
    {
        if (!On(Feature.Noise) || Storm) return;
        nx = px; ny = py; noise = 1;
        Alert(15 * perks.Silence);
        if (perks.Distract > 0) return;
        if (Distance(ownerX-px, ownerY-py) < 550 * perks.Silence) Investigate(px, py);
        if (dog.Active && Distance(dog.X-px,dog.Y-py) < 350 * perks.Silence)
        {
            dog.TargetX = px; dog.TargetY = py;
            dog.ListenTime = 2.5f; dog.ChaseTime = 0;
        }
    }

    static bool Sees(float px, float py, float facing, float range, float half, bool close = true)
    {
        float dx = x-px, dy = y-22-py, dist = Distance(dx,dy);
        return dist < range && ((close && dist < 26) || dx*Cos(facing)+dy*Sin(facing) > dist*Cos(half));
    }

    static void Patrol(float dt)
    {
        quietTime -= dt;
        if (hidden || (quietTime <= 0 && !Pursued))
            alert = Max(0,alert - dt*(hidden ? 5 : 2));
        scanning = false;
        if (perks.Distract > 0) return;
        if (watch == Watch.Charmed)
        {
            timer -= dt;
            if (timer > 0) return;
            watch = Watch.Patrol;
            goalX = ownerX; goalY = ownerY;
        }
        if (Camera)
        {
            scanAngle = PI/2 + .95f*Sin(elapsed*(challenge == Challenge.Scanner ? 1.65f : .91f));
            scanning = !Concealed && Sees(CameraX,CameraY,scanAngle,ScanRange,ScanWidth,false);
            if (scanning && elapsed >= nextScan)
            {
                Alert(40);
                Investigate(x,y-22);
                nextScan = elapsed + 3;
            }
        }
        if (On(Feature.Owner)) Owner(dt);
        if (state != 1 || watch == Watch.Charmed) return;
        if (second.Active) Follow(second,dt,false);
        if (dog.Active && state == 1 && watch != Watch.Charmed) Follow(dog,dt,true);
    }

    static void Owner(float dt)
    {
        timer -= dt;
        float dist = Distance(x-ownerX,y-22-ownerY);
        bool loud = challenge == Challenge.Sleepless || HasRule(Rule.ThinWalls);
        if (On(Feature.Noise) && !Storm && !Concealed && elapsed >= nextStepNoise &&
            Distance(vx,vy) > (loud ? 110 : 230) && dist < (loud ? 170 : 90) * perks.Silence)
        {
            Alert(10 * perks.Silence);
            if (loud) Investigate(x,y-22);
            nextStepNoise = elapsed + 1.8f;
        }
        if (!Concealed && Sees(ownerX,ownerY,angle,Range,HalfAngle))
        {
            if (watch != Watch.Chase) Alert(30);
            watch = Watch.Chase; timer = 1.6f;
        }
        if (watch == Watch.Chase)
        {
            if (Concealed) { watch = Watch.Inspect; timer = Min(timer,1.2f); }
            else
            {
                float lead = Smart >= 8 && dist > 52 ? .12f : 0;
                goalX = Math.Clamp(x+lead*vx,27,333);
                goalY = Math.Clamp(y-22+lead*vy,71,513);
                if (dist < 25 && jump <= 0) { Caught(); return; }
            }
        }
        if (watch != Watch.Patrol && timer <= 0)
        {
            watch = Watch.Patrol;
            goalX = ownerX;
            goalY = ownerY;
        }
        if (watch == Watch.Patrol && (Distance(goalX-ownerX,goalY-ownerY) < 2 ||
            ((Smart >= 4 || HasRule(Rule.Restless)) && elapsed >= nextTurn)))
        {
            bool reversal = elapsed >= nextTurn && Distance(goalX-ownerX,goalY-ownerY) >= 2;
            goalX = (reversal ? goalX > 180 : ownerX > 180) ? 72 : 288;
            goalY = Smart >= 2 ? rng.Next(173,302) : 239;
            if (challenge == Challenge.Duo) goalY = 318;
            else if (Smart >= 9 && collected != 0 && rng.Next(3) == 0) goalY = 410;
            if (Smart >= 4 || HasRule(Rule.Restless))
                nextTurn = elapsed + (HasRule(Rule.Restless) ? 1.3f : 2.5f) + rng.NextSingle()*2;
        }
        float speed = watch switch { Watch.Chase => 156, Watch.Inspect => 103, _ => 58 };
        MoveGuard(ref ownerX,ref ownerY,ref angle,goalX,goalY,speed*SpeedFactor*dt);
    }

    static void Follow(Sentry guard, float dt, bool hound)
    {
        guard.ListenTime -= dt;
        bool close = Near(guard.X,guard.Y,hound ? Scent : 26);
        if (Concealed || guard.ListenTime > 0) guard.ChaseTime = 0;
        else if (close || (!hound && Sees(guard.X,guard.Y,guard.Facing,Range,HalfAngle)))
        {
            if (guard.ChaseTime <= 0)
            {
                Alert(30);
                Investigate(x,y-22);
            }
            guard.ChaseTime = hound ? 1.1f : 1.5f;
        }
        else guard.ChaseTime -= dt;
        float speed = hound ? 51 : 55;
        if (guard.ChaseTime > 0)
        {
            if (Near(guard.X,guard.Y,hound ? 21 : 25) && jump <= 0) { Caught(); return; }
            guard.TargetX = x; guard.TargetY = y-22;
            speed = hound ? 166 : 138;
        }
        else if (guard.ListenTime > 0) speed = 143;
        else
        {
            guard.TargetX = guard.Right ? 298 : 62;
            guard.TargetY = hound ? (guard.Right ? 155 : 185) : challenge == Challenge.Duo ? 427 :
                (Smart >= 9 && collected != 0 ? 394 : 335);
            if (Distance(guard.TargetX-guard.X,guard.TargetY-guard.Y) < 2) guard.Right = !guard.Right;
        }
        MoveGuard(ref guard.X,ref guard.Y,ref guard.Facing,guard.TargetX,guard.TargetY,speed*SpeedFactor*dt);
    }

    static void MoveGuard(ref float px, ref float py, ref float facing, float tx, float ty, float step)
    {
        float dx = tx-px, dy = ty-py, dist = Distance(dx,dy);
        if (dist < 2) return;
        facing = Atan2(dy,dx);
        float k = Min(1,step/dist);
        px += dx*k; py += dy*k;
    }

    static void Caught()
    {
        if (state!=1 || perks.Safe || watch==Watch.Charmed) return;
        if (!forgiven && Talent(Breed.Ragdoll))
        {
            forgiven=true;
            watch=Watch.Charmed;
            timer=3;
            cat.play(Act.purr,true);
        }
        else if (!perks.Rescue()) state=3;
    }

    static void AddGuards(List<double> data)
    {
        data.AddRange([(int)rules,(int)challenge,second.X,second.Y,second.Facing,second.ChaseTime,
            dog.X,dog.Y,Scent,dog.ChaseTime,Camera ? CameraX : -1,CameraY,scanAngle,ScanRange,
            ScanWidth,scanning ? 1 : 0,perks.Distract]);
    }
}
