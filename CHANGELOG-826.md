# Classic Overtime 8.2.6 release candidate

For Satisfactory CL 588266 and SML 3.12.1 on Windows. This is the single Highwater plugin. Test on a new disposable world. Keep the original game and saves separate. Satisfactory Mod Manager can overwrite a manual installation.

## Changes to test

- Updated 78 machine bodies, belt and pipe connections, housing trim, clearance and moving parts. The Rolling Mill inputs are four metres apart. The Powered Miner pivots around its node near foundations.
- Workshop construction checks the site and reserves a free drive before the build gun commits. Dismantling releases the drive immediately. The starting pool still contains eight drives.
- Compact drills match the output filter to the selected ore, including chalk. Existing stacks and the choice between local deposits are retained.
- Outpost placement samples the Classic footprint for raised terrain. The resource seam uses the revised strata material.
- The landing cue waits for the pod sequence and initial tutorial step. Only the landing message is replaced. Exp34 still supports the experimental native presentation with `-HWNativeAdaProbe`. The existing radio is the default and fallback.

## Testing status

This candidate has no live-play clearance. Neither of the two historical runtime crashes has been proven fixed. Check the accompanying test ledger before using the archive. Existing saves can have old connector endpoints. Reconnect affected runs only on a disposable copy.
