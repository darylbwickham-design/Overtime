#include "Works.h"
#include "Engine/Texture2D.h"
#include "Unlocks/FGUnlockInfoOnly.h"
#include "UObject/StrongObjectPtr.h"
#include "UObject/UnrealType.h"
#include "FGGamePhase.h"

// The MAM stores its node coordinates and roads in a Blueprint struct.
// Use the same native bridge as the vehicle workshop for the current game build.
namespace HWResearch
{
    TArray<TStrongObjectPtr<UObject>>& ResearchObjects()
    {
        static TArray<TStrongObjectPtr<UObject>> Objects;
        return Objects;
    }
    UTexture2D* Artwork(const TCHAR* Key)
    {
        return LoadObject<UTexture2D>(nullptr,*FString::Printf(TEXT("/Highwater/Works/I_%s.I_%s"),Key,Key));
    }
    FProperty* Member(UStruct* Type, const TCHAR* Name)
    {
        const FString Prefix=FString(Name)+TEXT("_");
        for(TFieldIterator<FProperty> It(Type);It;++It)
            if(It->GetName()==Name || It->GetName().StartsWith(Prefix))return *It;
        return nullptr;
    }

    UFGUnlockInfoOnly* MakeInfoPreview(UObject* Outer, const FText& Title, const FText& Description, UTexture2D* Icon)
    {
        const auto* Class = LoadClass<UFGUnlockInfoOnly>(nullptr,
            TEXT("/Game/FactoryGame/Unlocks/BP_UnlockInfoOnly.BP_UnlockInfoOnly_C"));
        if (!Class) return nullptr;
        const auto* Name = FindFProperty<FTextProperty>(Class, TEXT("mUnlockName"));
        const auto* Details = FindFProperty<FTextProperty>(Class, TEXT("mUnlockDescription"));
        if (!Name || !Details) return nullptr;
        auto* Preview = NewObject<UFGUnlockInfoOnly>(Outer, Class);
        Name->SetPropertyValue_InContainer(Preview, Title);
        Details->SetPropertyValue_InContainer(Preview, Description);
        for (const TCHAR* Field : {TEXT("mUnlockIconBig"), TEXT("mUnlockIconSmall"), TEXT("mUnlockIconCategory")})
            if (const auto* IconField = FindFProperty<FObjectPropertyBase>(Class, Field))
                IconField->SetObjectPropertyValue_InContainer(Preview, Icon);
        return Preview;
    }

    struct FNodePointFields
    {
        const FIntProperty* X = nullptr;
        const FIntProperty* Y = nullptr;

        explicit FNodePointFields(const FStructProperty* Field)
        {
            if (Field && Field->Struct)
            {
                X = CastField<FIntProperty>(Member(Field->Struct, TEXT("X")));
                Y = CastField<FIntProperty>(Member(Field->Struct, TEXT("Y")));
            }
        }

        bool IsValid() const { return X && Y; }
        void Write(void* Data, FIntPoint Point) const
        {
            X->SetPropertyValue_InContainer(Data, Point.X);
            Y->SetPropertyValue_InContainer(Data, Point.Y);
        }
    };
}
void UHWStep::Setup(const TCHAR* Title,const TCHAR* Details,int32 Tier,const TCHAR* Icon,const FBill& Cost,const FSteps& Parents,const FPlans& Grants,int32 Index)
{
    using namespace HWResearch;
    if(!mUnlocks.IsEmpty())return;
    mType=Tier?ESchematicType::EST_Milestone:ESchematicType::EST_MAM;
    mTechTier=Tier;mDisplayName=FText::FromString(Title);mDescription=FText::FromString(Details);
    mCost=Cost;mTimeToComplete=Tier?30.f:15.f;mIsPlayerSpecific=false;
    auto* Image=Artwork(Icon);
    mSmallSchematicIcon=Image;mSchematicIcon.SetResourceObject(Image);mSchematicIcon.ImageSize=FVector2D(128,128);
    if(!Parents.IsEmpty())
    {
        auto* Required=NewObject<UHWGate>(this);
        Required->Link(Parents);ResearchObjects().Emplace(Required);
        mSchematicDependencies.Add(Required);mDependenciesBlocksSchematicAccess=true;
    }
    if(!Grants.IsEmpty())
    {
        auto* Class=LoadClass<UFGUnlockRecipe>(nullptr,TEXT("/Game/FactoryGame/Unlocks/BP_UnlockRecipe.BP_UnlockRecipe_C"));
    const auto* RecipesField = Class ? FindFProperty<FArrayProperty>(Class, TEXT("mRecipes")) : nullptr;
        const auto* RecipeField = RecipesField ? CastField<FClassProperty>(RecipesField->Inner) : nullptr;
        UFGUnlockRecipe* Unlock = nullptr;
        if (RecipeField)
        {
            // The stock Blueprint implements the reward widget interface used by the MAM.
            auto* Preview = NewObject<UFGUnlockRecipe>(this, Class);
            FScriptArrayHelper Entries(RecipesField, RecipesField->ContainerPtrToValuePtr<void>(Preview));
            Entries.EmptyValues();
            for (const auto& Recipe : Grants)
                RecipeField->SetObjectPropertyValue(Entries.GetRawPtr(Entries.AddValue()), Recipe.Get());
            Unlock = Preview;
        }
        else
        {
            auto* Native = NewObject<UHWGrant>(this);
            Native->Set(Grants);
            Unlock = Native;
        }
        ResearchObjects().Emplace(Unlock);
        mUnlocks.Add(Unlock);
    }
    else if(auto* Preview=MakeInfoPreview(this,mDisplayName,mDescription,Image))
    {
        ResearchObjects().Emplace(Preview);mUnlocks.Add(Preview);
    }

}
bool UHWTree::Layout(const TCHAR* Name,const TCHAR* Details,const TCHAR* Icon,const TArray<FHWNode>& List)
{
    using namespace HWResearch;
    if(!mNodes.IsEmpty())return true;
    mPreUnlockDisplayName=mDisplayName=FText::FromString(Name);
    mPreUnlockDescription=mPostUnlockDescription=FText::FromString(Details);
    auto* TreeIcon=Artwork(Icon);
    mResearchTreeIcon.SetResourceObject(TreeIcon);mResearchTreeIcon.ImageSize=FVector2D(128,128);
    auto* NodeClass=LoadClass<UFGResearchTreeNode>(nullptr,TEXT("/Game/FactoryGame/Schematics/Research/BPD_ResearchTreeNode.BPD_ResearchTreeNode_C"));
    auto* Data=NodeClass?FindFProperty<FStructProperty>(NodeClass,TEXT("mNodeDataStruct")):nullptr;
    if(!Data)return false;
    auto* Coord=CastField<FStructProperty>(Member(Data->Struct,TEXT("Coordinates")));
    auto* Schematic=CastField<FClassProperty>(Member(Data->Struct,TEXT("Schematic")));
    auto* Parents=CastField<FArrayProperty>(Member(Data->Struct,TEXT("Parents")));
    auto* Roads=CastField<FMapProperty>(Member(Data->Struct,TEXT("ChildrenAndRoads")));
    if(!Coord||!Schematic||!Parents||!Roads)return false;
    const auto* RoadValue = CastField<FStructProperty>(Roads->ValueProp);
    const auto* Points = RoadValue ? CastField<FArrayProperty>(Member(RoadValue->Struct, TEXT("Points"))) : nullptr;
    if (!Points) return false;
    const FNodePointFields Coordinates(Coord);
    const FNodePointFields ParentPoint(CastField<FStructProperty>(Parents->Inner));
    const FNodePointFields ChildPoint(CastField<FStructProperty>(Roads->KeyProp));
    const FNodePointFields RoadPoint(CastField<FStructProperty>(Points->Inner));
    if (!Coordinates.IsValid() || !ParentPoint.IsValid() || !ChildPoint.IsValid() || !RoadPoint.IsValid()) return false;
    TMap<FIntPoint,UFGResearchTreeNode*> ByPosition;
    for(const auto& Row:List)
    {
        auto* N=NewObject<UFGResearchTreeNode>(this,NodeClass);
        void* V=Data->ContainerPtrToValuePtr<void>(N);
        Schematic->SetObjectPropertyValue_InContainer(V,Row.Step);
        FIntPoint At(Row.X,Row.Y);
        Coordinates.Write(Coord->ContainerPtrToValuePtr<void>(V),At);
        if(ByPosition.Contains(At))return false;
        ByPosition.Add(At,N);
        ResearchObjects().Emplace(N);
        mNodes.Add(N);
    }
    for(const auto& Row:List)
    {
        FIntPoint At(Row.X,Row.Y);
        void* V=Data->ContainerPtrToValuePtr<void>(ByPosition.FindChecked(At));
        for(const FIntPoint& From:Row.Parents)
        {
            if(!ByPosition.Contains(From)||From.Y>=Row.Y)return false;
            FScriptArrayHelper L(Parents,Parents->ContainerPtrToValuePtr<void>(V));
            ParentPoint.Write(L.GetRawPtr(L.AddValue()),From);
            void* Prev=Data->ContainerPtrToValuePtr<void>(ByPosition.FindChecked(From));
            FScriptMapHelper Links(Roads,Roads->ContainerPtrToValuePtr<void>(Prev));
            const int32 Key=Links.AddDefaultValue_Invalid_NeedsRehash();
            ChildPoint.Write(Links.GetKeyPtr(Key),At);
            FScriptArrayHelper Bends(Points,Points->ContainerPtrToValuePtr<void>(Links.GetValuePtr(Key)));
            // The UI draws a stem before the first cell on a staggered grid.
            FIntPoint Cell=From;
            while(Cell!=At){
                if(Cell.X!=At.X){
                    Cell.Y+=(Cell.X%2==0?1:0);
                    Cell.X+=Cell.X<At.X?1:-1;
                    if(Cell.Y>=At.Y)return false;
                } else ++Cell.Y;
                if(Cell!=At && ByPosition.Contains(Cell))return false;
                RoadPoint.Write(Bends.GetRawPtr(Bends.AddValue()),Cell);
            }
            Links.Rehash();
        }
    }
    return !mNodes.IsEmpty();
}
void UHighwaterWorld::AdaptPhase(int32 Number,const TCHAR* Title,const FBill& Bill)
{
    auto* Phase=LoadObject<UFGGamePhase>(nullptr,*FString::Printf(TEXT("/Game/FactoryGame/GamePhases/GP_Project_Assembly_Phase_%d.GP_Project_Assembly_Phase_%d"),Number,Number));
    if(!Phase){UE_LOG(LogHighwater,Error,TEXT("Missing order %d"),Number);return;}
    Original.Add(Phase,TPair<FText,FBill>(Phase->mDisplayName,Phase->mCosts));
    PhaseAssets.Add(Phase);
    for(const auto& Item:Phase->mCosts)if(Item.ItemClass)PhaseAssets.AddUnique(Item.ItemClass.Get());
    // Keep the localized phase name supplied by the game.
    Phase->mCosts=Bill;
}

