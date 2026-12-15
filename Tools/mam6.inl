// Isolated lab only. Check the live dependency object after every unlock.
// Grant the stock HUB milestones as test inputs. Never force a MAM study.
if(FParse::Param(FCommandLine::Get(),TEXT("HighwaterResearch")))
{
 if(/*PROTECTED*/){UE_LOG(LogHighwater,Error,TEXT("QA research unprotected output"));FPlatformMisc::RequestExit(false);return;}
 const TArray<TArray<int32>> Parents={/*PARENTS*/};
 const TArray<FPlans> Rewards={/*REWARDS*/};
 const TArray<int32> Route={/*ROUTE*/};
 auto Fail=[&Steps](int32 J,const TCHAR* Why){
  UE_LOG(LogHighwater,Error,TEXT("QA research FAILED %s %s"),*Steps[J]->GetName(),Why);
  FPlatformMisc::RequestExit(false);
 };
 int32 Studies=0,Links=0,Gifts=0,Closed=0,Open=0;
 auto* Pioneer=Cast<AFGCharacterPlayer>(W->GetFirstPlayerController()->GetPawn());
 for(int32 Index:Route)
 {
  for(int32 J=0;J<Steps.Num();++J)
  {
   if(Parents[J].IsEmpty()||M->IsSchematicPurchased(Steps[J]))continue;
   bool Ready=true;
   for(auto I:Parents[J])Ready&=M->IsSchematicPurchased(Steps[I]);
   const bool Active=UFGSchematic::AreSchematicDependenciesMet(Steps[J],W);
   if(Active!=Ready){Fail(J,Ready?TEXT("missing permit"):TEXT("premature permit"));return;}
   if(Ready)++Open;else ++Closed;
   for(auto Reward:Rewards[J])if(R->GetAllAvailableRecipes().Contains(Reward)){
    Fail(J,TEXT("premature recipe"));return;
   }
  }
  auto S=Steps[Index];
  if(Parents[Index].IsEmpty()){
   if(!M->IsSchematicPurchased(S))M->GiveAccessToSchematic(S,nullptr,ESchematicUnlockFlags::Force|ESchematicUnlockFlags::BlockTelemetry|ESchematicUnlockFlags::SuppressNarrativeMessages);
  }else{
   if(M->IsSchematicPurchased(S)){Fail(Index,TEXT("already purchased"));return;}
   if(!UFGSchematic::AreSchematicDependenciesMet(S,W)){Fail(Index,TEXT("out of order"));return;}
   M->GiveAccessToSchematic(S,Pioneer,ESchematicUnlockFlags::BlockTelemetry|ESchematicUnlockFlags::SuppressNarrativeMessages);
   ++Studies;Links+=Parents[Index].Num();
   for(auto Reward:Rewards[Index]){
    if(!R->GetAllAvailableRecipes().Contains(Reward)){Fail(Index,TEXT("missing recipe"));return;}
    ++Gifts;
   }
  }
  if(!M->IsSchematicPurchased(S)){Fail(Index,TEXT("purchase refused"));return;}
 }
 UE_LOG(LogHighwater,Display,TEXT("QA research complete studies=%d links=%d grants=%d locked=%d available=%d"),Studies,Links,Gifts,Closed,Open);
 FPlatformMisc::RequestExit(false);return;
}
