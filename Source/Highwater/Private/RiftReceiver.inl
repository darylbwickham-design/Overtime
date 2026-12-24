   case ERiftRig::Knee:
   case ERiftRig::Scute:
   case ERiftRig::Race:
   case ERiftRig::JackBody:
   case ERiftRig::Spine:{
    const bool Link=Kind==ERiftRig::Knee;
    const int N=Link?Row.Index/100:Row.Index%10;
    const int Count=N==5?8:N==4?4:2;
    const int RowsOfPlate=N==5?10:N==4?6:N==3?4:3;
    const double BaseZ=ShoulderZ[N-1],HeightZ=ShoulderZ[N]-BaseZ;
    const double T=ExtensionAt(N);
    // The iris takes up the folded carriage first. At the lower stop the
    // heel dogs catch, then the head draws straight out of the knuckle pack.
    const double EndZ=BaseZ+HeightZ*T-25.;
    const double Folded=FMath::Max(Count*27.,(HeightZ-50.)/RowsOfPlate+3.);
    const double StartZ=FMath::Min(BaseZ+25.,EndZ-Folded);
    const double SpanZ=EndZ-StartZ;
    const double Step=(HeightZ-50.)/Count;
    const double Axial=SpanZ/Count;
    const double Radial=FMath::Sqrt(FMath::Max(0.,1.008016*Step*Step-Axial*Axial));
    const double Radius=N==5?519.:N==4?352.:N==3?295.:222.;
    const double Stroke=FMath::Clamp((SpanZ-Folded)/(HeightZ-50.-Folded),0.,1.);
    const double RadialDrive=Ease(Stroke,0.,.68);
    const double Packed=N==4?68.:N==5?70.:54.;
    const double Clearance=UnlockCage(N);
    // Roll the carriage radially on the exposed rails. The elbow rides
    // inside its envelope even for the longest links in the top bank.
    const double RadiusAtLock=Radius*.936;
    const double ReachNow=FMath::Min(FMath::Lerp(Packed,RadiusAtLock,RadialDrive),
      RadiusAtLock+Step*.089532117-Radial)+Clearance;
    // The packed links travel up with the optical cap. Start the packed
    // assembly below the lip, well before any material breaks the surface.
    Part->SetVisibility(T>0.);
    if(Link){
     const int K=Row.Index%10;
     Local(ReachNow-RadiusAtLock+(K%2?Radial:0.));
     P.Z=StartZ+Axial*K;
     Tilt(FMath::Atan2(K%2?-Radial:Radial,Axial));
    }else if(Kind==ERiftRig::Race){
     P.Z=Row.Index>=10?StartZ+12.:EndZ+25.;
    }else if(Kind==ERiftRig::JackBody){
     const int Jn=Row.Index/10;
     if(Jn>=20){
      // Draw the three lamellar courses out beneath the opened links.
      // Alternate banks slide into the seams after the leading sectors.
      const int Course=(Jn-20)/16;
      const int Bank=(Jn-20)%2;
      const double PitchZ=(HeightZ-50.)/3.;
      const double Home=Radius*.389+Bank*16.-Course*4.;
      const double Final=Radius*.746-Course*5.1-Bank*2.4;
      const double Raise=Ease(Stroke,.22,.69);
      const double Fan=Ease(Stroke,.555+Bank*.083,.89+Bank*.068);
      Local((Home-Final)*(1.-Fan)+Clearance);
      P.Z=FMath::Lerp(BaseZ-PitchZ-3.,StartZ,Raise)
         +Course*FMath::Max(0.,SpanZ-PitchZ)*.5*Ease(Stroke,.54,.993);
      break;
     }
     const double Pitch=(HeightZ-50.)/RowsOfPlate;
     P.Z=StartZ+(SpanZ-Pitch)*Jn/(RowsOfPlate-1);
    }else{
     const int Track=(Row.Index%10000)/10;
     if(Track<120){
      const bool Upper=(Track<20?Track:Track-20)%16>=8;
      P.Z+=(Upper?EndZ+25.-ShoulderZ[N]:StartZ-25.-BaseZ);
      if(Track<20)Local(ReachNow-RadiusAtLock);
      else{
       const int Slide=(Track-20)/16;
       const int Rails=N==5?5:N==4?4:3;
       Local((ReachNow-RadiusAtLock)*Slide/(Rails-1));
      }
     }else{
      // Plated shutters slide radially between links before the vertical
      // drive fans them out along their nesting direction. No vertex scaling.
      const int Jn=(Track-120)/8;
      const double Pitch=(HeightZ-50.)/RowsOfPlate;
      const double Home=N==2?132.:N==3?172.:N==4?222.:284.;
      const int Lane=(Track-120)%8;
      const double Splay=Ease(Stroke,.016*(Lane%4),.56+.021*(Lane%4));
      Local((Home-Radius*.905)*(1.-Splay)+Clearance);
      P.Z=StartZ+.5*Pitch+(SpanZ-Pitch)*Jn/(RowsOfPlate-1);
      if(Kind==ERiftRig::Scute){
       const double Side=Row.Index>=10000?1.:-1.;
       const double Width=(N==2?54.3:N==3?71.:N==4?94.8:126.)-2.3*Jn;
       // Pinned fold-over covers trail the knee. Opposed pairs close
       // progressively up the newly extended load-bearing sleeve.
       const double Delay=.142*Jn/(RowsOfPlate-1)+.013*(Lane%4);
       const double Unfold=Shared>=N?1.:Ease(U,.523+Delay,.782+Delay);
       const double Cam=Shared>=N?0.:Ease(U,.529+Delay,.637+Delay)*(1.-Ease(U,.694+Delay,.791+Delay));
       P+=Q.RotateVector(FVector(10.3,Side*Width*.428,0.));
       Q=Q*FQuat(FVector::UpVector,Side*FMath::Lerp(-3.09,.151,Unfold));
       // A small, controlled overtravel before the retaining dog seats.
       Q=Q*FQuat(FVector::UpVector,Side*.096*Cam);
      }
     }
    }
    break;
   }



