# Presses buttons in the RGB apps' windows by name (UI Automation), or lists a window's controls.
# Runs from Side Station, which runs as admin, because both apps run as admin.
# Input (stdin, one JSON line): {"op":"dump","win":"lconnect","depth":14}
#                            or {"op":"press","win":"msi","name":"Mystic Light","type":"Button","nth":0,"mouse":false}
# Output: one JSON line {ok, ...} or {ok:false, error}
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Mouse {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  public struct POINT { public int X, Y; }
  public static string Click(int x, int y) { POINT o, n; GetCursorPos(out o); SetCursorPos(x - 2, y); System.Threading.Thread.Sleep(50); SetCursorPos(x, y); mouse_event(1,1,0,0,0); mouse_event(1,-1,0,0,0); System.Threading.Thread.Sleep(120); GetCursorPos(out n); mouse_event(2,0,0,0,0); System.Threading.Thread.Sleep(90); mouse_event(4,0,0,0,0); System.Threading.Thread.Sleep(150); SetCursorPos(o.X, o.Y); return "at " + n.X + "," + n.Y; }
}
'@
[Mouse]::SetProcessDPIAware() | Out-Null # UI Automation gives real pixels; clicks must use them too
$A = [System.Windows.Automation.AutomationElement]
$TITLES = @{ lconnect = 'L-CONNECT*|L-Connect*'; msi = 'MSI Center*' }

function Find-Window($win) {
  if ($win -eq 'lconnectpop') {
    # L-Connect's colour picker opens as its own untitled window of the same process
    $main = Find-Window 'lconnect'; $procId = $main.Current.ProcessId
    foreach ($w in $A::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, (New-Object System.Windows.Automation.PropertyCondition($A::ProcessIdProperty, $procId)))) {
      if (-not [System.Windows.Automation.Automation]::Compare($w, $main)) { return $w } }
    throw "L-Connect's colour picker isn't open"
  }
  $pat = $TITLES[$win]; if (-not $pat) { throw "unknown window $win" }
  foreach ($w in $A::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)) {
    foreach ($p in $pat -split '\|') { if ($w.Current.Name -like $p) { return $w } }
  }
  throw "The $win window isn't open"
}
function Show-Window($w) {
  $h = [IntPtr]$w.Current.NativeWindowHandle
  if ([Mouse]::IsIconic($h)) { [Mouse]::ShowWindow($h, 9) | Out-Null; Start-Sleep -Milliseconds 400 }
  [Mouse]::SetForegroundWindow($h) | Out-Null
}
function Describe($e) {
  $c = $e.Current; $r = $c.BoundingRectangle
  $pats = ($e.GetSupportedPatterns() | % { $_.ProgrammaticName -replace 'PatternIdentifiers.Pattern','' }) -join ','
  $val = ''; $p = $null
  if ($e.TryGetCurrentPattern([System.Windows.Automation.RangeValuePattern]::Pattern, [ref]$p)) { $val = " value=$($p.Current.Value) ($($p.Current.Minimum)-$($p.Current.Maximum))" }
  elseif ($e.TryGetCurrentPattern([System.Windows.Automation.SelectionPattern]::Pattern, [ref]$p)) { $val = ' selected=' + (($p.Current.GetSelection() | % { $_.Current.Name }) -join '|') }
  elseif ($e.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$p)) { $val = " state=$($p.Current.ToggleState)" }
  elseif ($e.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$p)) { $val = " picked=$($p.Current.IsSelected)" }
  '{0} "{1}" id={2} [{3:0},{4:0} {5:0}x{6:0}] {7}{8}' -f ($c.ControlType.ProgrammaticName -replace 'ControlType.',''), $c.Name, $c.AutomationId, $r.X, $r.Y, $r.Width, $r.Height, $pats, $val
}
function Dump($e, $depth, $max, $out) {
  $out.Add((' ' * ($depth * 2)) + (Describe $e))
  if ($depth -ge $max) { return }
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $ch = $walker.GetFirstChild($e)
  while ($ch) { Dump $ch ($depth + 1) $max $out; $ch = $walker.GetNextSibling($ch) }
}
function Press($w, $q) {
  # "unless": skip this step when that control is already there (e.g. the page it opens is already showing)
  if ($q.unless -and $w.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::AutomationIdProperty, [string]$q.unless)))) { return 'skipped' }
  # a control is found by its automation id ("id") or its visible name ("name")
  $label = if ($q.id) { [string]$q.id } else { [string]$q.name }
  $cond = New-Object System.Windows.Automation.PropertyCondition($(if ($q.id) { $A::AutomationIdProperty } else { $A::NameProperty }), $label)
  $hits = @($w.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond))
  if ($q.type) { $hits = @($hits | ? { ($_.Current.ControlType.ProgrammaticName -replace 'ControlType.','') -eq $q.type }) }
  $nth = [int]$q.nth; if ($hits.Count -le $nth) { throw "No '$label' found in the $($q.win) window" }
  $e = $hits[$nth]; $how = $null; $p = $null
  # a greyed-out button (e.g. MSI's Apply with nothing changed) has nothing left to do
  if (-not $e.Current.IsEnabled -and $null -eq $q.value -and -not $q.pick) { return 'skipped (disabled)' }
  if ($null -ne $q.dx) {
    # pop-ups the button finder can't see: click at a fixed distance from the control they hang off
    Show-Window $w; $r = $e.Current.BoundingRectangle
    return 'mouse ' + [Mouse]::Click([int]($r.X + [int]$q.dx), [int]($r.Y + [int]$q.dy))
  }
  if ($null -ne $q.value) {
    # sliders: set the value directly
    if (-not $e.TryGetCurrentPattern([System.Windows.Automation.RangeValuePattern]::Pattern, [ref]$p)) { throw "'$label' isn't a slider" }
    $p.SetValue([double]$q.value); return "value $($p.Current.Value)"
  }
  if ($q.pick) {
    # lists: open, choose the entry by name, close
    $ec = $null; if ($e.TryGetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern, [ref]$ec)) { $ec.Expand(); Start-Sleep -Milliseconds 300 }
    $item = $e.FindFirst([System.Windows.Automation.TreeScope]::Descendants, (New-Object System.Windows.Automation.PropertyCondition($A::NameProperty, [string]$q.pick)))
    if (-not $item -or -not $item.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$p)) { throw "No '$($q.pick)' in '$label'" }
    $p.Select(); if ($ec) { try { $ec.Collapse() } catch {} }; return "picked $($q.pick)"
  }
  if (-not $q.mouse) {
    if ($e.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$p)) { $p.Invoke(); $how = 'invoke' }
    elseif ($e.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$p)) { $p.Select(); $how = 'select' }
    elseif ($e.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$p)) {
      # "on"/"off" in a step says which state the switch must end in, so pressing twice can't flip it back
      $want = @{ on = 'On'; off = 'Off' }[[string]$q.state]
      if (-not $want -or $p.Current.ToggleState.ToString() -ne $want) { $p.Toggle() }; $how = 'toggle'
    }
  }
  if (-not $how) {
    Show-Window $w; $r = $e.Current.BoundingRectangle
    if ($r.IsEmpty) { throw "'$label' is off screen" }
    $how = 'mouse ' + [Mouse]::Click([int]($r.X + $r.Width / 2), [int]($r.Y + $r.Height / 2))
  }
  return $how
}

$q = [Console]::In.ReadLine() | ConvertFrom-Json
try {
  $w = Find-Window $q.win
  if ($q.op -eq 'dump') {
    $out = New-Object System.Collections.Generic.List[string]; Dump $w 0 ([int]($q.depth, 14 -ne $null)[0]) $out
    @{ ok = $true; tree = ($out -join "`n") } | ConvertTo-Json -Compress
  } elseif ($q.op -eq 'press') {
    @{ ok = $true; how = (Press $w $q) } | ConvertTo-Json -Compress
  } else { throw "unknown op" }
} catch { @{ ok = $false; error = $_.Exception.Message } | ConvertTo-Json -Compress }
