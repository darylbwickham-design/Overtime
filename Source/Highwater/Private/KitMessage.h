#pragma once

#include "Narrative/FGMessage.h"
#include "KitMessage.generated.h"

// The UI and player history can retain a message across travel and saves.
// Give the single Exp34 presentation a stable /Script/Highwater identity.
UCLASS()
class UHWKitMessage final : public UFGMessage
{
 GENERATED_BODY()
public:
 UHWKitMessage();
};
