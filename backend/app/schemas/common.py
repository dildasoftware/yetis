from typing import Literal

Subject = Literal["MATH", "SCI"]
Day = Literal["MON", "TUE", "WED", "THU", "FRI"]
Mode = Literal["LIVE", "DEMO"]
QualityMode = Literal["LIVE", "DEMO", "RULES"]
PackageStatus = Literal["draft", "review", "approved", "rejected"]
ProgressState = Literal["not_started", "in_progress", "done", "stuck"]
Channel = Literal["app", "school_device", "paper"]
Verdict = Literal["PASS", "REVIEW", "REJECT"]
CheckId = Literal["ANSWER", "OUTCOME", "ACCESS", "LANGUAGE", "VISUAL"]
CheckStatus = Literal["PASS", "FAIL", "UNKNOWN"]
