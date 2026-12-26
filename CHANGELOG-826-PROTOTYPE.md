# Overtime 8.2.6 native ADA prototype

Launch the development build with `-HWNativeAdaProbe`. Start a fresh world with onboarding enabled, exit the pod and dismantle it to recover the Outpost Kit. This is the existing Exp34 trigger.

The prototype sends the recorded line to Satisfactory's native message widget and starts WAV playback when the widget exposes its subtitle. Native skip should stop the WAV. The existing objective progression and upgrade chime handlers still run on their original events.

Check the log for `Native ADA probe: submitted Exp34` followed by `subtitle and Exp34 playback started`. The existing radio display resumes if the native subtitle fails to start.

Verify the ADA sender, incoming sound, subtitle timing, skip and completion mark with the game visible. The remaining expedition cues, story triggers and pod film are still separate integration work.
