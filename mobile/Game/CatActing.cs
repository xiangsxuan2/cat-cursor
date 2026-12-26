#nullable enable
using static System.MathF;

// Visual reactions only. Input, detection and the pickup clock never wait for a pose.
sealed class CatActing(int breed)
{
    enum Habit { Belly, Blink, Stalk, Bounce, Tilt, Hook, Kick, Talk, Wash, Scratch, Knead, Roll, Shake, Spin }
    int cycle;
    float rest, launch=10, release=10, scare=10, escaped=10, reward=10, box=10, emerge=10;
    float nearFood, lastSpeed, brake, danger;
    bool aimed, chased, hidden, gold;
    public float Puff, Pupil, Tongue, Spark, Peek, BoxTime, ExitJump;
    public bool PawOverFace;
    static float Ramp(float x)=>Math.Clamp(x,0,1);
    static float Pulse(float t,float duration)=>t<=0 || t>=duration ? 0 : Sin(PI*t/duration);
    static float Blend(float t,float duration)=>Ramp(t*6)*Ramp((duration-t)*6);
    static void Move(ref V3 joint,V3 to,float amount)=>joint=V3.Mix(joint,to,amount);

    public void Update(float dt,Point2? target,Movement cat,List<Body> props,List<Owner> owners,
                       Body? shelter,bool noise,bool took,Carry bag)
    {
        launch+=dt; release+=dt; scare+=dt; escaped+=dt; reward+=dt; emerge+=dt;
        bool chase=owners.Exists(o=>o.Mode==Watch.Chase);
        if (noise || chase && !chased) scare=0;
        if (!chase && chased) escaped=0;
        chased=chase;
        if (took) reward=0;
        if (hidden && shelter==null) emerge=0;
        hidden=shelter!=null;
        box=hidden ? box+dt : 0;
        danger=0;
        if (shelter!=null)
            foreach(var o in owners)
                danger=Max(danger,Ramp((117-Point2.Distance(o.Position,shelter.Position))/42));
        if (target.HasValue && !aimed) launch=0;
        if (!target.HasValue && aimed) release=0;
        aimed=target.HasValue;
        float speed=cat.Velocity.Length();
        brake=Max(brake-dt*4,lastSpeed>155 && speed<75 ? 1 : 0);
        lastSpeed=speed;
        nearFood=0;
        gold=false;
        if (bag.Paw!=null || hidden) return;
        foreach(var food in props)
        {
            if (!food.Active || food.Spec.Value==0) continue;
            float k=Ramp((100-Point2.Distance(cat.Position,food.Position))/58);
            if (k<=nearFood || !FloorPlan.Clear(cat.Position,food.Position,props)) continue;
            nearFood=k;
            gold=food.Spec.Art==Art.Gold;
        }
    }

    public void Active()=>rest=0;
    public bool FaceCamera=>!chased && !hidden && (!aimed || reward<1 || scare<1.9f);
    Habit Current => rest<2 ? (Habit)breed : (Habit)(8+(cycle*2+(rest>=5?1:0))%6);
    public Act Rest(float dt)
    {
        rest+=dt;
        if (chased || hidden || aimed && scare>=1.9f) { rest=0; return Act.idle; }
        if (scare<1.9f) return scare<.42f ? Act.idle : Act.sit;
        if (release<1 || reward<1) return Act.idle;
        if (rest>=14) { rest=0; cycle++; }
        if (rest<2 || rest>=3 && rest<7)
            return Current switch {
                Habit.Belly or Habit.Blink or Habit.Wash or Habit.Scratch or Habit.Tilt => Act.sit,
                Habit.Spin=>Act.run, Habit.Talk=>Act.meow, _=>Act.idle
            };
        return rest switch { <3=>Act.idle, <8.35f=>Act.stretch, <10=>Act.sit, <13=>Act.sleep, _=>Act.wake };
    }

    public Pose Draw(Animator a,Carry bag,Phase state,out float angle,out EyeMode eyes)
    {
        Pose p=a.pose;
        eyes=a.eyes;
        angle=a.heading+a.spin;
        if (rest>=8.35f && rest<10 && a.act==Act.sit)
        {
            float yawn=Pulse(rest-8.35f,1.65f);
            p.mouth=2*yawn; p.headPitch+=.48f*yawn; p.eyeOpen*=1-yawn;
        }
        float t=a.time, wave=Sin(a.phase*2*PI);
        Puff=Pupil=Tongue=Spark=0;
        PawOverFace=false;
        BoxTime=box;
        Peek=(1-danger)*Blend((box-.45f)%3.2f,2.1f);
        ExitJump=Pulse(emerge,.38f);
        if (state==Phase.Caught)
        {
            angle=-PI/2; eyes=EyeMode.open;
            p=Pose.Rest; p.head.z-=12; p.headYaw=.44f; p.earBack=1; p.tailUp=0; Pupil=1;
            return p;
        }
        if (state==Phase.Home) return p;

        if (a.act is Act.walk or Act.run)
        {
            float load=Ramp(bag.Weight/6f);
            p.hip.z-=7*load; p.chest.z-=5*load;
            p.hip.y+=wave*6*load; p.headRoll+=wave*.22f*load;
            if (breed==1) { p.head.z-=7; p.tailUp*=.42f; }
            if (breed==6) { p.hip.z-=6; p.chest.z-=6; p.head.z-=6; }
        }
        if (bag.Paw==null && !hidden)
        {
            if (scare<1.9f && scare>.42f && a.act==Act.sit)
                Wash(ref p,scare-.42f,Blend(scare-.42f,1.48f));
            else if (!aimed && !chased && rest>0 && release>=1 && reward>=1 && scare>=1.9f &&
                     (rest<2 || rest>=3 && rest<7))
                Idle(ref p,ref angle,rest<2?rest:(rest-3)%2);
            if (aimed && emerge>.4f && !chased && scare>=1.9f)
            {
                Pounce(ref p,launch);
                if (lastSpeed<16 && launch>.55f)
                {
                    float tap=Pulse((launch-.55f)%1.8f,.68f);
                    Move(ref p.fl,new(34,7,9),tap);
                    p.headRoll+=.32f*Sin(t*4); p.tailSideCurl+=.12f*Sin(t*18);
                }
            }
            if (!aimed && release<1 && scare>1.9f && reward>1 && !chased)
            {
                float slap=Pulse(release,.36f), look=Pulse(release-.26f,.74f);
                Move(ref p.fr,new(33,-6,5),slap);
                Move(ref p.fl,new(33,6,5),slap);
                Move(ref p.fl,new(28,11,29),look);
                p.head.z-=13*slap+8*look; p.headPitch-=.55f*look;
                p.headRoll+=.38f*look; p.headYaw+=.5f*look;
            }
            if (nearFood>0 && !chased)
            {
                p.headYaw+=Sin(t*16)*.72f*nearFood;
                p.head.z-=nearFood*(7+3*Sin(t*25));
                p.headPitch-=.3f*nearFood;
                Pupil=nearFood;
                if (gold) Spark=nearFood;
            }
            p.lift+=22*ExitJump;
            p.fl.x+=13*brake; p.fr.x+=13*brake; p.hip.z-=9*brake;
        }
        else if (breed==5 && bag.Paw!=null) p.fl.x+=11*Pulse(bag.Progress,.36f);

        if (reward<.95f && !chased)
        {
            Tongue=Pulse(reward-.09f,.38f)+Pulse(reward-.48f,.4f);
            p.headPitch+=.35f*Tongue; p.tailUp+=.5f*Tongue;
            if (Tongue>.35f) eyes=EyeMode.happy;
        }
        if (!chased && escaped<.8f) p.headYaw+=1.3f*Pulse(escaped,.8f);
        Puff=Max(chased?.68f:0,Ramp(1-scare/.72f));
        if (Puff>0)
        {
            float jump=Pulse(scare,.38f);
            p.lift+=29*jump; p.earBack=Puff; p.tailUp=1.35f; p.tailCurl=.03f;
            p.fl.z+=14*jump; p.fr.z+=10*jump;
            if (breed==3) p.rollX+=.48f*jump;
            if (chased && lastSpeed<16) p.fr=new(21,-9,25);
            Pupil=1;
        }
        return p;
    }

    void Pounce(ref Pose p,float t)
    {
        float crouch=Pulse(t,.29f), leap=Pulse(t-.23f,.29f);
        p.hip.y+=9*Sin(t*48)*crouch; p.hip.z+=6*crouch;
        p.tailSide+=.7f*Sin(t*48)*crouch;
        p.chest.z-=11*crouch; p.head.z-=14*crouch;
        p.lift+=(breed==2?23:14)*leap;
        Move(ref p.fl,new(35,7,10),leap);
        Move(ref p.fr,new(35,-7,10),leap);
    }

    void Wash(ref Pose p,float t,float k)
    {
        float wipe=.5f+.5f*Sin(11*t);
        Move(ref p.fl,new(29,5+wipe*10,44+wipe*23),k);
        p.head.z-=6*k; p.headRoll+=.28f*k; p.headYaw+=.48f*k;
        Tongue=(1-wipe)*k; PawOverFace=k>.6f;
    }

    void Idle(ref Pose p,ref float angle,float t)
    {
        float k=Blend(t,2), s=Sin(6*t), fast=Sin(21*t);
        switch(Current)
        {
            case Habit.Belly:
                Move(ref p.fl,new(19,7,24+5*s),k); p.chestR+=3*k;
                Tongue=k*Max(0,s); break;
            case Habit.Blink:
                p.eyeOpen*=1-.92f*Pulse(t-.35f,1.25f); p.tailSideCurl+=.24f*s*k; break;
            case Habit.Stalk: Pounce(ref p,t-.52f); break;
            case Habit.Bounce:
                p.lift+=20*Abs(s)*k; p.rollX=.44f*s*k; p.earBack=k; break;
            case Habit.Tilt:
                p.headRoll=.43f*s*k; p.eyeOpen*=1-.94f*Pulse(t-.9f,.7f); break;
            case Habit.Hook:
                Move(ref p.fl,new(41,14*s,10),k); p.headYaw=.48f*s; break;
            case Habit.Kick:
                p.hl.z+=k*(8+7*fast); p.hr.z+=k*(8-7*fast); p.hip.z+=8*k; break;
            case Habit.Talk: p.mouth=k*(.6f+.4f*s); p.headRoll=.26f*k*s; break;
            case Habit.Wash: Wash(ref p,t,k); break;
            case Habit.Scratch:
                p.head.z-=14*k; p.headRoll=.44f*k;
                Move(ref p.hl,new(7,21,42+6*fast),k); break;
            case Habit.Knead:
                p.fl.z+=k*(6+6*s); p.fr.z+=k*(6-6*s); p.head.z-=7*k; break;
            case Habit.Roll:
                p.rollX=(PI+.32f*s)*Pulse(t,2);
                Move(ref p.head,new(26,0,27),k); p.tuck=k; p.tailUp*=1-k; break;
            case Habit.Shake:
                p.headYaw=fast*.65f*k; p.hip.y=5*Sin(21*t-2)*k; p.tailSide=fast*k; break;
            case Habit.Spin:
                angle+=4*PI*M.smooth(t/2); p.headYaw=k; p.tailSide=1.4f*k; break;
        }
    }
}
