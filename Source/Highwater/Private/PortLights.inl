namespace HWPortLight
{
 static UStaticMesh* Shape(const TCHAR* Name)
 {
  if(FCString::Strcmp(Name,TEXT("FieldSeal"))==0||FCString::Strcmp(Name,TEXT("FieldGuide"))==0)
   return LoadObject<UStaticMesh>(nullptr,*FString::Printf(TEXT("/Highwater/Works/SM_%s.SM_%s"),Name,Name));
  return LoadObject<UStaticMesh>(nullptr,*FString::Printf(TEXT("/Highwater/Works/SM_Port5%s.SM_Port5%s"),Name,Name));
 }
 static UStaticMeshComponent* Mount(AHWMachine* Owner,USceneComponent* Port,const TCHAR* Key)
 {
  auto* Model=Shape(Key);if(!Model)return nullptr;
  auto* Part=NewObject<UStaticMeshComponent>(Owner,NAME_None,RF_Transient);
  Part->SetMobility(EComponentMobility::Movable);
  Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
  Part->SetGenerateOverlapEvents(false);Part->SetCanEverAffectNavigation(false);
  Part->SetCastShadow(false);Part->SetStaticMesh(Model);
  Part->SetupAttachment(Port);
  if(const FVector* Offset=Owner->BeltTrimOffsets.Find(Port->GetFName()))
   Part->SetRelativeLocation(*Offset);
  if(const float* Width=Owner->BeltTrimScales.Find(Port->GetFName()))
   Part->SetRelativeScale3D(FVector(1.,*Width,1.));
  Part->RegisterComponent();
  return Part;
 }
}
void AHWMachine::InstallSignals()
{
 if(GetNetMode()==NM_DedicatedServer)return;
 auto Add=[this](USceneComponent* Port,bool Pipe,bool Out){
  HWPortLight::Mount(this,Port,Pipe?TEXT("Collar"):TEXT("Lining"));
  HWPortLight::Mount(this,Port,Pipe?TEXT("FieldSeal"):TEXT("FieldGuide"));
  auto* Arrows=HWPortLight::Mount(this,Port,Pipe?(Out?TEXT("PipeOut"):TEXT("PipeIn")):(Out?TEXT("BeltOut"):TEXT("BeltIn")));
  if(!Arrows)return;
  auto* Ink=Arrows->CreateDynamicMaterialInstance(0);
  if(!Ink)return;
  Ink->SetVectorParameterValue(TEXT("Signal"),Out?FLinearColor(0,0,0):FLinearColor(2.7f,.83f,.12f));
  if(Out)OutputLights.Add({Port,Ink,false});
 };
 TInlineComponentArray<UFGFactoryConnectionComponent*> Belts(this);
 for(auto* P:Belts)Add(P,false,P->GetDirection()==EFactoryConnectionDirection::FCD_OUTPUT);
 TInlineComponentArray<UFGPipeConnectionComponent*> Pipes(this);
 for(auto* P:Pipes)Add(P,true,P->GetPipeConnectionType()==EPipeConnectionType::PCT_PRODUCER);
 RefreshSignals();
}
void AHWMachine::RefreshSignals()
{
 const auto Job=GetCurrentRecipe();
 for(auto& Light:OutputLights)
 {
  auto* Port=Light.Port.Get();auto* Ink=Light.Ink.Get();
  if(!Port||!Ink)continue;
  auto* Pipe=Cast<UFGPipeConnectionComponent>(Port);
  const int32 I=Pipe?Pipe->GetInventoryAccessIndex():CastChecked<UFGFactoryConnectionComponent>(Port)->GetInventoryAccessIndex();
  bool On=false;
  if(Job){
   const auto& Goods=Job.GetDefaultObject()->GetProducts();
   if(Goods.IsValidIndex(I)&&Goods[I].ItemClass){
    const auto Item=Goods[I].ItemClass;
    On=(Pipe!=nullptr)==(UFGItemDescriptor::GetForm(Item)!=EResourceForm::RF_SOLID);
    if(On&&mOutputInventory&&I<mOutputInventory->GetSizeLinear()){
     const auto Filter=mOutputInventory->GetAllowedItemOnIndex(I);
     if(Filter&&Filter!=Item)On=false;
    }
   }
  }
  if(On==Light.On)continue;
  Light.On=On;
  Ink->SetVectorParameterValue(TEXT("Signal"),On?FLinearColor(.47f,3.2f,1.08f):FLinearColor(0,0,0));
 }
}
