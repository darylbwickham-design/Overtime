// Heading die follows the feed quill. Keep the four heads on the shank
// centre lines. Scaling the whole four-up blank in XY moved the centres.
static double HWPressEase(double T,double A,double B)
{
 const double V=FMath::Clamp((T-A)/(B-A),0.,1.);
 return V*V*V*(10.+V*(6.*V-15.));
}
static bool HWHeadingPose(UHWDrive* D,int32 Tool,double T)
{
 const auto Ease=[T](double A,double B){return HWPressEase(T,A,B);};
 const double Feed=246.*(1.-Ease(.002,.132)-Ease(.869,.999));
 const double Form=3.*Ease(.24,.345)+2.*Ease(.495,.59)+Ease(.725,.79);
 const double Lift=10.*(1.-Ease(.14,.24))+6.*(Ease(.36,.425)-Ease(.425,.495))
  +4.*(Ease(.605,.665)-Ease(.665,.725))+16.*Ease(.797,.862);
 const double Contact=29.-Form;
 if(Tool==4){
  D->SetRelativeLocationAndRotation(D->Origin+FVector(0,0,Contact+Lift+7.),FQuat::Identity);
 }else if(Tool==6){
  D->SetRelativeTransform(FTransform(FQuat::Identity,D->Origin));
 }else if(Tool==40||Tool==41){
  const bool Head=Tool==41;
  D->SetVisibility(true);
  D->SetRelativeTransform(FTransform(FQuat::Identity,D->Origin+FVector(0,Feed,Head?15.:0.),FVector(1,1,Head?(Contact-15.)/8.:1.)));
 }else return false;
 return true;
}
