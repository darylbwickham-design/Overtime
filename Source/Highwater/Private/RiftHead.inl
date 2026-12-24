   case ERiftRig::Seat:{
    // 16 spokes shoulder the jaws. Six distinct racks run over one another.
    // The front two skirts swing out from behind the end stop to close the rim.
    const int Layer=Row.Index/200;
    const int Sector=Row.Index%200/10, Shoe=Row.Index%10;
    const double Delay=(Sector%4)*.009;
    const double Rise=Shared>=5?1.:Ease(U,.498+Delay,.697+Delay);
    const double Roll=Shared>=5?1.:Ease(U,.645+Delay,.803+Delay);
    const double EndR[]={550.,1067.,1360.,1720.};
    const int From=FMath::Max(0,Shared-5);
    const double R=FMath::Lerp(EndR[From],EndR[SiteRift-5],Ease(U,.06+Delay,.453+Delay));
    if(Shoe==8){
     // Fan the shutter shoes outward under the parked stop. The forward
     // shoe extends with the optical lid rather than leaving it in midair.
     const double ParkLid=Ease(UnlockPort,0.,.57);
     Local(182.*ParkLid+(Sector==0?119.*UnlockPort:0.));
     P.Z=LidZ-2.-26.*ParkLid+(Sector==0?26.*UnlockPort:0.);
     // Carry the carrier leaves on the underside of the existing iris.
     // The free edges pivot out after the lid clears the upright racks.
     const double LeafLift=Shared>=5?1.:Ease(U,.618+Delay,.788+Delay);
     Pivot(148.,1.566*(1.-LeafLift));
     Part->SetVisibility(Shared>=5||U>.088);
     break;
    }
    const int Slide=FMath::Min(Shoe,5);
    const double RootR=FMath::Lerp(112.,322.,Roll);
    const double Run=(R-592.)*Slide/5.;
    P=Q.RotateVector(FVector(RootR,0.,HeaderZ+32.-590.*(1.-Rise)));
    Tilt((1.-Roll)*1.5707963267948966);
    Local(Run);
    P+=Q.GetUpVector()*(40.*Slide);
    if(Layer){
     // As a rack clears the preceding guides its nested side guards
     // fan tangentially. Keep the tapered banks inside their own sector.
     const double Width=FMath::Clamp((RootR+Run)*.193-54.,0.,99.);
     const double RailZ=Layer==1?16.:Layer==2?-12.:-24.;
     P+=Q.RotateVector(FVector(0.,Layer==1?0.:Layer==2?-Width:Width,RailZ));
    }
    if(Shoe>=6){
     const double Side=Shoe==6?-1.:1.;
     const double Splay=FMath::Clamp((R-550.)/1170.,0.,1.);
     const double Angle=Side*(1.39-1.18*Splay);
     P+=Q.RotateVector(FVector(248.,Side*45.,0.));
     Q=Q*FQuat(FVector::UpVector,Angle);
     P+=Q.RotateVector(FVector(0.,Side*132.2,0.));
    }
    Part->SetVisibility(Rise>0.);
    break;
   }
   case ERiftRig::Knuckle:
   case ERiftRig::Gimbal:{
    // A rigid straight cassette comes up through the open loader. The heel
    // travels along the head rail, then elbow and nose unlatch in succession.
    const int Index=Kind==ERiftRig::Knuckle?Row.Index:Row.Index/10;
    const int Arm=Index/3,Link=Index%3;
    const int Tool=Kind==ERiftRig::Knuckle?0:Row.Index%10;
    const double Clock=Shared>=7?1.:(U-.518-.093*Arm)/.193;
    const double Eject=Ease(Clock,0.,.318);
    const double Shoe=Ease(Clock,.318,.665);
    const double FromR=1035.+290.*(SiteRift==8?Ease(U,.06,.453):0.);
    const double Travel8=SiteRift==8?U:0.;
    const double Recoil=Charge*.064+Break*.137;
    const double Axis=(Arm+.5)*1.5707963267948966;
    const FQuat Heading(FVector::UpVector,Axis);
    const double BaseHeight=HeaderZ+462.-2960.*(1.-Eject);
    P=Heading.RotateVector(FVector(FromR*Shoe,0.,BaseHeight));
    Part->SetVisibility(Eject>0.);
    // Links expand via two nested metal slides, each with a positive stop.
    static constexpr double Span[]={803.,937.,793.};
    static constexpr double Stroke[]={510.91,596.82,502.95};
    static constexpr double Rest[]={.42515,.09022,-.58048};
    for(int Jn=0;Jn<=Link;Jn++){
     const double Start=.083+.145*Jn+.012*(Arm%2);
     const double First=Ease(Travel8,Start,Start+.281);
     const double Last=Ease(Travel8,Start+.188,Start+.477);
     const double Lock=Ease(Clock,.506+.088*Jn,.81+.086*Jn);
     const double Curl=Ease(Clock,.441+.052*Jn,.636+.054*Jn)*(1.-Lock);
     const double Unwind=Ease(Travel8,Start,Start+.207)*(1.-Ease(Travel8,Start+.354,Start+.558));
     const double Bend=Rest[Jn]*Lock+Curl*(Jn==2?.31:.724)+.27*First+
      Unwind*(Jn==0?.276:Jn==1?.61:.825)+Recoil*Lock*(Jn==1?0.:1.);
     Q=Heading*FQuat(FVector::RightVector,Bend);
     const double Run=Stroke[Jn]*(First+Last);
     if(Jn<Link){P+=Q.GetUpVector()*(Span[Jn]+Run);continue;}
     if(Tool==1||Tool==2)P+=Q.GetUpVector()*(Tool==1?Stroke[Jn]*First:Run);
     if(Tool==9){Q=Heading;break;}
     if(Tool>=3){
      const double Side=(Tool==5||Tool==6||Tool==8)?1.:-1.;
      const int Bank=Tool>=7?1:Tool%2==0?2:0;
      const double Open=Ease(Travel8,Start+.225+Bank*.0865,Start+.429+Bank*.0865);
      const double Swing=Ease(Clock,.612+.049*Jn,.93+.032*Jn);
      const double Yaw=Side*(1.571-.37*Swing-1.066*Open);
      P+=Q.RotateVector(FVector(136.-14.4*Bank,Side*(194.+38.1*Bank),Span[Jn]*.5+(Bank==2?Run:Bank==1?Stroke[Jn]*First:0.)));
      Q=Q*FQuat(FVector::UpVector,Yaw);
     }
    }
    break;
   }
