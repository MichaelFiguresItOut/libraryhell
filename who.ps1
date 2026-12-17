Get-CimInstance Win32_Process -Filter "ProcessId=16996 or ProcessId=26536" | ForEach-Object {
  "PID $($_.ProcessId): $($_.CommandLine)"
  "  cwd: $((Get-Process -Id $_.ProcessId).Path)"
}
try { $h = Get-CimInstance Win32_Process -Filter "ProcessId=16996 or ProcessId=26536"; foreach ($p in $h) { $cwd = (Invoke-CimMethod -InputObject $p -MethodName GetOwner).UserName; } } catch {}