   case ERiftRig::Socket:
   case ERiftRig::Yoke:
   case ERiftRig::Brace:{
    const bool Ram=Kind==ERiftRig::Brace;
    const int Lane=Ram?Row.Index/3:Row.Index%4,Sleeve=Row.Index%3;
    const double Across=Lane%2?321.9:-321.9;
    const FQuat Wing(FVector::UpVector,FMath::DegreesToRadians(Lane<2?-120.:120.));
    P=Wing.RotateVector(FVector(RadiusNow,Across,Bed+185.3));
    // All rams travel the same distance. The socket follows the
    // last sleeve in its own yaw frame and stays level through the lift.

    // IV lands just above the reflector housing. V uses a different bank
    // of knee pins, so the heel stops re-index as the arm swings across.
    static constexpr double Seat[]={904.5,1574.96,1613.45,1297.27,1991.25,2060.77};
    const double Elevation[]={.383972435,.35037552,.45889505,.41555225,.52886973,.49542361};
    const double Slew=Fixed==Top?1.:Travel;
    const double Pitch=FMath::Lerp(Elevation[Fixed],Elevation[Top],Slew);
    const double Yaw=Across>0.?.046:-.046;
    const FQuat SocketAxis=Wing*FQuat(FVector::UpVector,Yaw);
    Q=SocketAxis*
      FQuat(FVector::RightVector,Pitch-1.5707963267948966);
    // Both banks share one clock. The larger slide travels first and
    // carries the nested rod. Then the smaller rod takes the remaining load.
    const double First=Ease(U,Fixed?.243:.284,Fixed?.4205:.532);
    const double Second=Ease(U,Fixed?.4205:.532,Fixed?.598:.780);
    constexpr double EyeOffset=904.5;
    const double BeforeStroke=(Seat[Fixed]-EyeOffset)*.5;
    const double AfterStroke=(Seat[Top]-EyeOffset)*.5;
    const double Middle=FMath::Lerp(BeforeStroke,AfterStroke,First);
    const double Inner=FMath::Lerp(BeforeStroke,AfterStroke,Second);
    if(Ram){
     if(Sleeve)P+=Q.GetUpVector()*(Middle+(Sleeve==2?Inner:0.));
    }else{
     // A fixed-height fork rides the terminal pin even before commissioning.
     // The bearing rotates about the same lateral axis as the rod eye.
     P+=Q.GetUpVector()*(EyeOffset+Middle+Inner);
     Q=SocketAxis;
     if(Kind==ERiftRig::Yoke&&Row.Index>=4){
      // Release the key before moving the shoe. Re-seat only when the
      // knuckles at the next stop have finished unfolding. The opposed
      // rails present different faces of the angled pin head to each key.
      const bool Outer=Lane==0||Lane==3;
      const double Stops[]={59.,Outer?25.:17.,Outer?36.:-8.,59.,59.,59.};
      const double Withdraw=Ease(U,.019,.228);
      const double Engage=Fixed?Ease(U,.54,.665):Ease(U,.677,.817);
      const double ParkedKey=FMath::Lerp(Stops[Fixed],59.,Withdraw);
      Local(Fixed==Top?Stops[Top]:FMath::Lerp(ParkedKey,Stops[Top],Engage));
      // The outer dogs follow the offset IV saddle, then centre again
      // as the jaws withdraw for the next lift.
      const double Offset=Fixed==1?(Top==1?1.:1.-Withdraw):Top==1?Engage:0.;
      if(Outer)P+=Q.GetRightVector()*((Lane==0?9.:-9.)*Offset);
     }
    }
    break;
   }
