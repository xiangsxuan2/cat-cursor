using static System.MathF;
public partial class Game
{
    enum Breed { Orange, Black, Tabby, Cow, Ragdoll, Calico, Munchkin, Siamese }
    enum Watch { Patrol, Inspect, Chase, Charmed }
    static Breed breed;
    static Watch watch;
    static float ownerX, ownerY, angle, goalX, goalY, timer, noise, nx, ny;
    static float boost, jump, energy, nextMeow, laser, laserCooldown;
    static bool hidden, forgiven, wet, sun, onRobot;
    static int broken, value, weight;
    static readonly (float x,float y)[] cups = [(138,362),(238,210)];
    static readonly int[] prices = [100,250,100,600,250];
    static int Price(int i) => breed == Breed.Calico && i == 2 ? 600 : prices[i];
    static int Weight(int i) => Price(i) switch { 600 => 4, 250 => 2, _ => 1 };
    static int Capacity => breed switch { Breed.Orange => 15, Breed.Calico => 8, _ => 10 };
    static float Load => weight/10f; // Same meal, same visible growth for every breed.
    static float LaserX => 179 + 51*Cos(3*elapsed);
    static float LaserY => 146 + 23*Sin(3*elapsed);
    static float Distance(float a,float b) => Sqrt(a*a+b*b);
    const float Range = 128, HalfAngle = .57f;

    static void SetupKitchen(int choice)
    {
        breed = (Breed)choice;
        ownerX = 79; ownerY = 239;
        angle = timer = noise = boost = jump = laser = laserCooldown = 0;
        nextMeow = 7;
        goalX = 288; goalY = 239;
        energy = 1;
        watch = Watch.Patrol;
        hidden = forgiven = wet = sun = onRobot = false;
        broken = value = weight = 0;
    }

    static void Sound(float px,float py)
    {
        nx = px; ny = py; noise = 1;
        if (watch is Watch.Chase or Watch.Charmed) return;
        watch = Watch.Inspect;
        goalX = px; goalY = py; timer = 4;
    }

    static void Patrol(float dt)
    {
        timer -= dt;
        float dx = x-ownerX, dy = y-22-ownerY;
        float distance = Distance(dx,dy);
        bool dark = breed == Breed.Black && y-22 < 130 && !sun && !Near(LaserX,LaserY,38);
        bool seen = !hidden && !dark && distance < Range &&
            (distance < 26 || dx*Cos(angle)+dy*Sin(angle) > distance*Cos(HalfAngle));
        if (watch != Watch.Charmed && seen) { watch = Watch.Chase; timer = 1.6f; }
        if (watch == Watch.Chase)
        {
            if (!hidden && !dark)
            {
                goalX = x; goalY = y-22;
                if (distance < 25 && jump <= 0)
                {
                    if (!forgiven && breed == Breed.Ragdoll)
                    {
                        forgiven = true; watch = Watch.Charmed; timer = 3;
                        cat.play(Act.purr,true);
                    }
                    else state = 3;
                }
            }
            else { watch = Watch.Inspect; timer = Min(timer,1.2f); }
        }
        if (watch == Watch.Charmed && timer > 0) return;
        if (watch != Watch.Patrol && timer <= 0)
        {
            watch = Watch.Patrol;
            goalX = ownerX > 180 ? 72 : 288; goalY = 239;
        }
        dx = goalX-ownerX; dy = goalY-ownerY;
        float len = Distance(dx,dy);
        if (len < 2)
        {
            if (watch == Watch.Patrol) goalX = goalX > 180 ? 72 : 288;
            return;
        }
        angle = Atan2(dy,dx);
        float step = Min(len,dt*(watch == Watch.Chase ? 156 : watch == Watch.Inspect ? 103 : 58));
        ownerX += step*Cos(angle); ownerY += step*Sin(angle);
    }

    static void Play(float dt,float tx,float ty)
    {
        elapsed += dt;
        noise -= dt; boost -= dt; jump -= dt; laser -= dt; laserCooldown -= dt;
        bool pressed = tx >= 0;
        float dx = pressed ? tx-x : 0, dy = pressed ? ty-y : 0;
        if (laser > 0 && pressed) { dx = LaserX-x; dy = LaserY+22-y; }
        if (jump > 0) { dx = 0; dy = -55; }
        float pace = breed switch { Breed.Orange => 248, Breed.Tabby => 394, _ => 315 };
        float limit = pace*(1-.48f*Load)*(wet ? .5f : 1)*(boost>0 ? 1.45f : 1)*(.8f+.2f*energy);
        float gain = Min(12,limit/Max(1,Distance(dx,dy)));
        float blend = 1-Exp(-20*dt);
        vx += (dx*gain-vx)*blend; vy += (dy*gain-vy)*blend;
        if (onRobot && !pressed) { x = RobotX; y = 342; vx = vy = 0; }
        x = Math.Clamp(x+vx*dt,27,333);
        y = Math.Clamp(y+vy*dt,93,535);
        float speed = Distance(vx,vy);
        hidden = Near(51,272,27) || (breed == Breed.Munchkin && Near(319,151,23));
        wet = Near(232,397,28);
        sun = Near(49,105,34);
        energy = Math.Clamp(energy+dt*(sun ? 1 : speed>100 ? -.12f : .03f),0,1);
        onRobot = Near(RobotX,320,23);
        if ((broken&4)==0 && Near(312,302,23)) { broken |= 4; boost = 5; if (catching<0) cat.play(Act.roll,true); }
        if ((broken&8)==0 && Near(109,161,23)) { broken |= 8; jump = breed==Breed.Munchkin ? .12f : .26f; }
        if (laserCooldown<=0 && Near(LaserX,LaserY,19)) { laser = .38f; laserCooldown = 3; }
        if ((broken&16)==0 && Near(51,356,22)) { broken |= 16; Sound(51,356); if (catching<0) cat.play(Act.bothPaws,true); }
        for(int i=0;i<cups.Length;i++)
        {
            var cup = cups[i];
            if ((broken & (1<<i))!=0 || !Near(cup.x,cup.y,breed==Breed.Cow ? 35 : 21)) continue;
            broken |= 1<<i;
            Sound(cup.x,cup.y);
            if (breed==Breed.Cow) value += 100;
        }
        if (!hidden && elapsed >= nextMeow && (breed==Breed.Siamese || (breed==Breed.Tabby && speed>305)))
        {
            nextMeow = elapsed+5;
            Sound(breed==Breed.Siamese ? 360-x : x,y-22);
            if(catching<0) cat.play(Act.meow,true);
        }
        Patrol(dt);
        if (elapsed>=45) state = 3;
        else if (state==1 && collected!=0 && Near(180,496,44)) state = 2;
        if (state!=1) return;
        if (speed>20 && (catching<0 || cat.t>=Contact))
        {
            float turn = Atan2(-vy,vx)-cat.heading;
            cat.heading += Atan2(Sin(turn),Cos(turn))*blend;
        }
        cat.gait = 1+speed/134;
        if (catching<0 && (cat.act is Act.roll or Act.purr or Act.meow or Act.bothPaws) && cat.t<.34f) return;
        if (sun && speed<16 && catching<0) cat.play(Act.sleep);
        else if (onRobot && !pressed && catching<0) cat.play(Act.sit);
        else if (wet && speed<16 && catching<0) cat.play(Act.leftPaw);
        else Animate(dt,speed);
    }

    static void AddKitchen(List<double> data)
    {
        data.AddRange([value, Load, ownerX, ownerY, angle, (int)watch, Range, HalfAngle,
            hidden?1:0, broken, nx, ny, noise, boost, jump, LaserX, LaserY, laser,
            wet?1:0, sun?1:0, energy, onRobot?1:0, Capacity, weight]);
        for(int i=0;i<fish.Length;i++) data.Add(Price(i));
        foreach(var p in cups) data.AddRange([p.x,p.y]);
    }
}
