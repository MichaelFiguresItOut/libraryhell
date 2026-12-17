# Kill every stray `python -m http.server 8787` process (stale dev servers
# from earlier sessions). Matches on the command line so unrelated pythons
# are untouched.
Get-CimInstance Win32_Process |
  Where-Object { $_.CommandLine -like '*http.server 8787*' -or
                 $_.CommandLine -like '*server.py*' } |
  ForEach-Object {
    Write-Output ("killing {0}: {1}" -f $_.ProcessId, $_.CommandLine)
    Stop-Process -Id $_.ProcessId -Force
  }