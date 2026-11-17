$ErrorActionPreference = 'Stop'
$auditDir = $PSScriptRoot
$plan = Get-Content -LiteralPath (Join-Path $auditDir 'plan.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$root = (Resolve-Path -LiteralPath $plan.root).Path
$allowed = [IO.Path]::GetFullPath((Join-Path $root 'D98T6_侏罗纪公园T6/02_临时')) + [IO.Path]::DirectorySeparatorChar
$cutoff = [DateTimeOffset]::Parse($plan.cutoff).UtcDateTime
function Resolve-SafeFile([string]$relative) {
    $full = [IO.Path]::GetFullPath((Join-Path $root $relative))
    if (-not $full.StartsWith($root + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw "Outside workspace: $relative" }
    $item = Get-Item -LiteralPath $full -Force
    if ($item.PSIsContainer) { throw "Not a file: $relative" }
    $ancestor = $item
    while ($null -ne $ancestor) {
        if ($ancestor.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Reparse path: $relative" }
        if ($ancestor.FullName -eq $root) { break }
        if ($ancestor -is [IO.FileInfo]) { $ancestor = $ancestor.Directory } else { $ancestor = $ancestor.Parent }
    }
    return $item
}
$statusBefore = @(& git -C $root status --porcelain --untracked-files=no)
$tracked = @(& git -C $root -c core.quotepath=false ls-files)
$deleteSet = @{}
foreach ($entry in $plan.files) { $deleteSet[$entry.path] = $true }
$keepers = @{}
# Validate the entire plan before deleting any file.
foreach ($entry in $plan.files) {
    $item = Resolve-SafeFile $entry.path
    if (-not $item.FullName.StartsWith($allowed, [StringComparison]::OrdinalIgnoreCase)) { throw "Outside cache root: $($entry.path)" }
    if ($tracked -contains $entry.path) { throw "Tracked: $($entry.path)" }
    if ($entry.reason -notin @('old_exact_duplicate', 'old_log')) { throw 'Unknown deletion reason' }
    if ($item.LastWriteTimeUtc -ge $cutoff -or $item.CreationTimeUtc -ge $cutoff -or $item.Length -ne $entry.bytes) { throw "Changed/recent file: $($entry.path)" }
    if ((Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash -ne $entry.sha256) { throw "Content changed: $($entry.path)" }
    if ($entry.reason -eq 'old_exact_duplicate') {
        if (-not $entry.retainedCopy -or $deleteSet.ContainsKey($entry.retainedCopy)) { throw 'Invalid retained copy' }
        if (-not $keepers.ContainsKey($entry.retainedCopy)) {
            $keep = Resolve-SafeFile $entry.retainedCopy
            $keepers[$entry.retainedCopy] = (Get-FileHash -LiteralPath $keep.FullName -Algorithm SHA256).Hash
        }
        if ($keepers[$entry.retainedCopy] -ne $entry.sha256) { throw "Retained copy differs: $($entry.path)" }
    } elseif ($item.Extension -ne '.log') { throw 'Not a log' }
}
$deleted = [Collections.Generic.List[object]]::new()
$journal = Join-Path $auditDir 'deleted.jsonl'
foreach ($entry in $plan.files) {
    $item = Resolve-SafeFile $entry.path
    if ($item.LastWriteTimeUtc -ge $cutoff -or $item.CreationTimeUtc -ge $cutoff -or (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash -ne $entry.sha256) { throw "File changed before deletion: $($entry.path)" }
    Remove-Item -LiteralPath $item.FullName -Force
    $deleted.Add($entry)
    $entry | ConvertTo-Json -Compress | Add-Content -LiteralPath $journal -Encoding UTF8
}
$checked = 0
foreach ($entry in $plan.protectedChecks) {
    $item = Resolve-SafeFile $entry.path
    if ((Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash -ne $entry.sha256) { throw "Protected content changed: $($entry.path)" }
    $checked++
}
$statusAfter = @(& git -C $root status --porcelain --untracked-files=no)
$statusUnchanged = ($statusBefore -join "`n") -ceq ($statusAfter -join "`n")
$report = [ordered]@{ deletedCount = $deleted.Count; deletedBytes = ($deleted | Measure-Object -Property bytes -Sum).Sum; protectedFilesVerified = $checked; trackedStatusUnchanged = $statusUnchanged; cutoff = $plan.cutoff; completedAt = [DateTimeOffset]::Now.ToString('o') }
$report | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $auditDir 'result.json') -Encoding UTF8
$report | ConvertTo-Json
if (-not $statusUnchanged) { throw 'Tracked status changed during cleanup; inspect concurrent changes.' }
