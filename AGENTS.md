

## Development Principles

Follow sensible, established software engineering practices:

- Prioritize readability, maintainability, modularity, and simplicity.
- Organize code logically and separate unrelated responsibilities where practical.
- Use descriptive naming, named constants, and clear interfaces.
- Avoid duplicated logic and unnecessary complexity.
- Avoid excessive abstractions, unnecessary classes, and overengineering.
- Preserve existing functionality and behavior unless explicitly instructed otherwise.
- Make focused changes and avoid modifying unrelated functionality.
- Keep existing libraries and dependencies unless there is a good reason to change them.

## Shell Command Safety (Windows)

Environment: this machine runs **Windows 11 Pro**. The bash tool is **git-bash (MINGW64/MSYS2)** — a POSIX-like shell on Windows, not Linux. Assume Windows tools are available (`powershell.exe`, `cmd.exe`, `winget`, `nvidia-smi`) and Linux-only tools are not (e.g. no `/usr/bin/time`, no GNU coreutils behavior guaranteed). Paths like `C:\...` work, and `/c/...` git-bash style paths also work.

- Never run unrestricted recursive searches from filesystem roots (`/`, `C:\`, or other drive roots). Never use `find /` or equivalent commands that scan the entire computer.
- Keep searches scoped to the project or a specific known directory.
- If searching outside the project is necessary, explicitly limit the search to relevant directories. Never scan all drives or network locations.
- Prefer targeted searches over broad filesystem scans. If a command takes too long, stop it and narrow the search.
- Never use `2>nul` or `>nul` redirects on Windows — they can create literal files named `nul`/`null`. Always use `2>/dev/null` in bash commands.

## Bash Tool Quoting Rules (git-bash)

Commands run through git-bash (MSYS), which parses and expands the command string before anything else sees it. This silently corrupts most non-trivial commands, so follow these rules instead of retrying inline variants:

- **Never pass PowerShell code containing `$` variables inline** via `powershell -Command "..."` — bash expands `$var`, `$_`, `$env:X` to empty strings first, and PowerShell then fails with ParserErrors (`Missing argument`, `Missing ')' in method call`, `unexpected token`). Do not try to fix this with extra escaping; it never works reliably.
- **For any PowerShell with variables, loops, or quotes: use the `write` tool to create a `.ps1` file, then run it** with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File script.ps1`. This is the reliable pattern — do it on the first attempt rather than trying an inline command first.
- Same applies to complex Python or any script with quotes: write it to a file with the `write` tool instead of using heredocs (`cat > file <<'EOF'`), which corrupt complex quoting.
- Avoid backticks and deeply nested quotes in inline commands; git-bash quoting rules conflict with PowerShell's.
- `/usr/bin/time` does not exist in git-bash — use the bash `time` keyword, `Measure-Command` in PowerShell, or timestamp around the command instead.
- Arguments starting with `/` (e.g. `curl -w`, API paths) can be mangled by MSYS path conversion into Windows paths; prefix with `MSYS_NO_PATHCONV=1` if output looks path-corrupted.
- Long-running commands time out at 120 seconds; for longer work, run in the background and poll, or pass an explicit timeout.

## Working Preferences

This is a hobby project, not commercial production software.

- Prefer practical implementation over lengthy investigation and planning.
- Make reasonable decisions independently and keep moving.
- Avoid repeatedly examining the same code or producing lengthy investigation reports.
- Do not perform excessive testing when a simpler practical verification is sufficient.
- Explain important decisions and any functionality that could not be verified.

## Git and Repository Safety

- Never commit or push changes to GitHub without first obtaining explicit user approval.
- Make the requested local changes, then summarize the exact files to be committed and the proposed commit message.
- Wait for explicit approval before committing or pushing.
