#pragma once

#include "Hologram/FGFactoryHologram.h"
#include "WorksPreview.generated.h"

// Highwater declares the machine connectors as native default subobjects.
// Restore any the standard Blueprint preview pass didn't pick up.
UCLASS()
class AHWWorksPreview : public AFGFactoryHologram
{
 GENERATED_BODY()
public:
 virtual void BeginPlay() override;
};
