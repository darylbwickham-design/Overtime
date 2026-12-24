   case ERiftRig::Bore:
   case ERiftRig::Flange:
   case ERiftRig::Barrel:
   case ERiftRig::Plenum:
   case ERiftRig::Shroud:
   case ERiftRig::Bridge:
   case ERiftRig::Rotor:{
    // One nested package follows the previous header. It passes inside the
    // 3.2 m loader, then fixed-length undercarriages straighten radially.
    static constexpr double FieldR[]={1030.4,920.,1009.2,1148.4,1174.5,1305.,1624.};
    const int Id=Row.Index;
    const bool Jacket=Kind==ERiftRig::Shroud;
    const bool RailArm=Kind==ERiftRig::Bridge;
    const int Sub=Jacket?Id%300:Kind==ERiftRig::Flange?Id/6:Id%128;
    const int Section=Jacket?Sub/32:RailArm?Id/4:Sub%8;
    const int Azimuth=Jacket?2*((Sub/4)%8)+1:Sub/8;
    const double T=Section<Locked?1.:(U-.06)*NewCount/CourseTime-(Section-Locked);
    const double HeightCm=Seats[Section+1]-Seats[Section];
    const double Rise=Extension[Section];
    const double Rim=FieldR[Section]*1.09;
    const double Delay=.011*(Azimuth%4);
    const double Open=Ease(T,.534+Delay,.807+Delay);
    const double Inside=FMath::Lerp(144.,356.,Open);
    const double Outside=FMath::Lerp(243.,Rim,Open);
    const double Bottom=Seats[Section]-HeightCm*(1.-Rise);
    // The seated header conceals the first 3.2m of headroom. Do not render
    // parked magazines through the lower stanchions.
    Part->SetVisibility(T>0.);
    P.Z-=HeightCm*(1.-Rise);
    if(RailArm){
     // The service jack rides up the gantry with the header. Adjacent
     // sleeves share the same receiver axis and engage widest-first.
     const int Tube=Id%4;
     // Pre-compensate for the 48 degree mast slew, so the head terminates
     // at the third trunnion (67.5 degrees) instead of the space beside it.
     const double Angle=FMath::DegreesToRadians(115.5);
     const double Dx=Rim*FMath::Cos(Angle)+700.,Dy=Rim*FMath::Sin(Angle)-2180.;
     const double Stroke=(FMath::Sqrt(Dx*Dx+Dy*Dy)-366.)/3.;
     // Rise against the rear upright, opposite the inspection cab. This
     // bypasses the centres of the previously locked booms. Feed the
     // collapsed cartridge into the new saddle before slewing it down.
     const double Home=-470.;
     const double Track=1.-Ease(T,.431,.546);
     P=FVector(-700.-285.*Track,2180.+156.*Track,
      FMath::Lerp(Home,Seats[Section]+65.,Ease(T,.024,.432)));
     Q=FQuat(FVector::UpVector,FMath::Atan2(Dy,Dx));
     Tilt(-1.5707963267948966*(1.-Ease(T,.546,.801)));
     for(int K=0;K<Tube;K++)Local(Stroke*Ease(T,.814+.055*K,.881+.055*K));
     break;
    }
    auto JointAngle=[&](int K){
     // Opposite banks are released together. The top two links stay
     // curled while the lower elbow drives the armour clear of the loader.
     const double Lead=.529+Delay+.023*K;
     const double Wave=Ease(T,Lead,Lead+.123)*(1.-Ease(T,.677+Delay+.033*K,.813+Delay+.035*K));
     // The service mast occupies one azimuth in the last, widest bay.
     const double Limit=Section==6&&Azimuth==3?.36:1.;
     return Wave*Limit*(K==0?.788:K==1?-.536:K==2?.491:-.227);
    };
    if(Kind==ERiftRig::Barrel){
     Local(Inside-356.);
     // Positive drive from the scissor rack. Keep the liner closed at
     // intermediate radii too, including when the outer tiles are bowed.
     if(Id>=128)P+=Q.RotateVector(FVector(0.,(Id<256?48.9:-48.9)*(1.-Open),0.));
    }else if(Kind==ERiftRig::Plenum){
     Local(Outside-Rim);
     if(Id>=128){
      const int Tray=Id/128-1;
      // Springs draw the exchanger skin with the shoe, instead of
      // leaving an open cage while waiting for the last catch. The outer
      // edge stays in its 22.5-degree sector. Differing rack ratios give
      // each leaf a short lead over its neighbour before the dogs seat.
      const int Leaves=Azimuth%2?2:4;
      const double Pitch=Azimuth%2?FMath::Min(74.,(.195*Rim-38.)/3.):FMath::Min(75.5,(.197*Rim-37.)/4.);
      const double Lead=(Leaves-1-Tray/2)*.071;
      const double Run=Pitch*(1+Tray/2)*Open*(1.+Lead*(1.-Open));
      P+=Q.RotateVector(FVector(0.,(Tray%2?Run:-Run),0.));
     }
    }else if(Kind==ERiftRig::Bore){
     const int Leaf=Id/128-2;
     const double W=FMath::Min(73.1,(Rim+356.)*.03965);
     const double Side=Leaf<0?-1.:1.;
     const double Fold=1.-Ease(T,.676+Delay,.891+Delay);
     const double Return=1.-Ease(T,.726+Delay,.942+Delay);
     P=Q.RotateVector(FVector((Inside+Outside)*.5,0.,Bottom));
     if(Leaf){
      P+=Q.RotateVector(FVector(0.,Side*W*.5,0.));
      const FQuat Inner=Q*FQuat(FVector::UpVector,-2.942*Fold);
      if(Leaf==1||Leaf==-1)Q=Inner;
      else{
       P+=Inner.RotateVector(FVector(0.,Side*W,0.));
       Q=Q*FQuat(FVector::UpVector,-.185*Return);
      }
     }
    }else if(Kind==ERiftRig::Flange){
     const int K=Id%6;
     const double L=(Rim-356.)/6.+1.4;
     const double Run=(Outside-Inside)/6.;
     const double Lift=FMath::Sqrt(FMath::Max(0.,L*L-Run*Run));
     P=Q.RotateVector(FVector(Inside+Run*K,0.,Bottom+65.+(K%2?Lift:0.)));
     Tilt(FMath::Atan2(K%2?Lift:-Lift,Run));
    }else if(Kind==ERiftRig::Rotor&&Id>=128&&Id<384){
     Local(Outside-Rim);
     const bool Upper=Id>=256;
     if(Upper&&Azimuth%2){
      // The top chord is actually pinned to the last moving tile.
      const double SpanCm=(HeightCm-800.)*.25;
      P=Q.RotateVector(FVector(Outside,0.,Bottom+455.));
      for(int K=0;K<3;K++){
       const double Alpha=JointAngle(K);
       Local(SpanCm*FMath::Sin(Alpha));P.Z+=SpanCm*FMath::Cos(Alpha);
      }
      Tilt(JointAngle(3));
      P+=Q.RotateVector(FVector(-63.6,0.,SpanCm-36.2));
     }
     const double Lock=Ease(T,Upper?.875:.831,Upper?.999:.969);
     const double Turn=(Upper?-1.:1.)*(1.-Lock)*1.5707963267948966;
     // Chord is clocked at pi/16 in the horizontal plane.
     Q=Q*FQuat(FVector(.9807852804,.195090322,0.),Turn);
    }else if(Jacket){
     // Four travelling links on common trunnions. Each carries opposing
     // telescopic cheek plates. The outer guide drags a folded edge with
     // it, which peels over its pin only after clearing the inner plate.
     const int Link=Sub%4;
     const double Length=(HeightCm-800.)*.25;
     Local(Outside-Rim);
     P.Z=Bottom+455.;
     for(int K=0;K<=Link;K++){
      const double Angle=JointAngle(K);
      if(K==Link)Tilt(Angle);
      else{Local(Length*FMath::Sin(Angle));P.Z+=Length*FMath::Cos(Angle);}
     }
     if(Id>=300){
      const int Slot=Id/300;
      const double Side=Slot%2?-1.:1.;
      const double Clock=T-.021*Link-.6*Delay;
      const double Inner=Ease(Clock,.635,.746);
      const double Outer=Ease(Clock,.69,.809);
      const double Run=59.8*(Inner+(Slot>2?Outer:0.));
      P+=Q.RotateVector(FVector(0.,Side*Run,0.));
      if(Slot>4){
       P+=Q.RotateVector(FVector(Side<0.?-35.2:-50.2,Side*32.1,0.));
       // Rotation axis passes through the fixed long hinge on the
       // outside runner, following the full pitch of the moving tile.
       Q=Q*FQuat(FVector::UpVector,-Side*3.141592653589793*(1.-Ease(Clock,.812,.913)));
      }
     }
    }else Local(Outside-Rim);
    break;
   }


