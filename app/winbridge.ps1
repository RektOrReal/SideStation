# Side Station Windows bridge: what's playing in any app (Windows media controls) + per-app volume (Windows mixer).
# Talks JSON lines: commands on stdin, state on stdout. Exits when Side Station closes stdin.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$pref = $env:DECK_MUSIC  # preferred player, matched against the media app id (e.g. Spotify, chrome, msedge, youtube-music)

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices;
namespace DeckAudio {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom {}
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceEnumerator { [PreserveSig] int EnumAudioEndpoints(int f, int m, out IntPtr d); [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice dev); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDevice { [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioEndpointVolume {
    [PreserveSig] int RegisterControlChangeNotify(IntPtr n); [PreserveSig] int UnregisterControlChangeNotify(IntPtr n); [PreserveSig] int GetChannelCount(out uint c);
    [PreserveSig] int SetMasterVolumeLevel(float db, ref Guid g); [PreserveSig] int SetMasterVolumeLevelScalar(float v, ref Guid g);
    [PreserveSig] int GetMasterVolumeLevel(out float db); [PreserveSig] int GetMasterVolumeLevelScalar(out float v);
    [PreserveSig] int SetChannelVolumeLevel(uint c, float db, ref Guid g); [PreserveSig] int SetChannelVolumeLevelScalar(uint c, float v, ref Guid g);
    [PreserveSig] int GetChannelVolumeLevel(uint c, out float db); [PreserveSig] int GetChannelVolumeLevelScalar(uint c, out float v);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }
  [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionManager2 { [PreserveSig] int GetAudioSessionControl(IntPtr a, int b, out IntPtr c); [PreserveSig] int GetSimpleAudioVolume(IntPtr a, int b, out IntPtr c);
    [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator e); }
  [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionEnumerator { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetSession(int i, out IAudioSessionControl2 s); }
  [ComImport, Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionControl2 {
    [PreserveSig] int GetState(out int s); [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string n);
    [PreserveSig] int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string n, ref Guid g); [PreserveSig] int GetIconPath(out IntPtr p);
    [PreserveSig] int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string p, ref Guid g); [PreserveSig] int GetGroupingParam(out Guid g);
    [PreserveSig] int SetGroupingParam(ref Guid g, ref Guid c); [PreserveSig] int RegisterAudioSessionNotification(IntPtr n);
    [PreserveSig] int UnregisterAudioSessionNotification(IntPtr n); [PreserveSig] int GetSessionIdentifier(out IntPtr s);
    [PreserveSig] int GetSessionInstanceIdentifier(out IntPtr s); [PreserveSig] int GetProcessId(out uint pid); [PreserveSig] int IsSystemSoundsSession(); }
  [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface ISimpleAudioVolume { [PreserveSig] int SetMasterVolume(float v, ref Guid g); [PreserveSig] int GetMasterVolume(out float v);
    [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }

  public class Session { public uint Pid; public bool System; public float Level; public bool Muted; }
  public static class Audio {
    static IMMDevice Dev() { var e = (IMMDeviceEnumerator)new MMDeviceEnumeratorCom(); IMMDevice d; Marshal.ThrowExceptionForHR(e.GetDefaultAudioEndpoint(0, 0, out d)); return d; }
    static object Act(Guid iid) { object o; Marshal.ThrowExceptionForHR(Dev().Activate(ref iid, 23, IntPtr.Zero, out o)); return o; }
    static IAudioEndpointVolume Ep() { return (IAudioEndpointVolume)Act(typeof(IAudioEndpointVolume).GUID); }
    public static float MasterLevel() { float v; Ep().GetMasterVolumeLevelScalar(out v); return v; }
    public static bool MasterMuted() { bool m; Ep().GetMute(out m); return m; }
    public static void SetMaster(float level, int mute) { var g = Guid.Empty; var ep = Ep(); if (level >= 0) ep.SetMasterVolumeLevelScalar(level, ref g); if (mute >= 0) ep.SetMute(mute == 1, ref g); }
    static List<IAudioSessionControl2> Controls() {
      var mgr = (IAudioSessionManager2)Act(typeof(IAudioSessionManager2).GUID);
      IAudioSessionEnumerator en; Marshal.ThrowExceptionForHR(mgr.GetSessionEnumerator(out en));
      int n; en.GetCount(out n); var list = new List<IAudioSessionControl2>();
      for (int i = 0; i < n; i++) { IAudioSessionControl2 c; if (en.GetSession(i, out c) == 0) list.Add(c); }
      return list; }
    public static List<Session> Sessions() {
      var r = new List<Session>();
      foreach (var c in Controls()) {
        int st; c.GetState(out st); if (st == 2) continue; // expired
        uint pid; c.GetProcessId(out pid); var v = (ISimpleAudioVolume)c; float l; bool m; v.GetMasterVolume(out l); v.GetMute(out m);
        r.Add(new Session { Pid = pid, System = c.IsSystemSoundsSession() == 0, Level = l, Muted = m }); }
      return r; }
    // level < 0 leaves the level alone; mute -1 leaves it, 0/1 sets it
    public static void Set(uint[] pids, bool system, float level, int mute) {
      var g = Guid.Empty;
      foreach (var c in Controls()) {
        uint pid; c.GetProcessId(out pid); bool sys = c.IsSystemSoundsSession() == 0;
        if (system ? !sys : (sys || Array.IndexOf(pids, pid) < 0)) continue;
        var v = (ISimpleAudioVolume)c; if (level >= 0) v.SetMasterVolume(level, ref g); if (mute >= 0) v.SetMute(mute == 1, ref g); } }
  }
}
'@

# ---- Windows media controls (WinRT from Windows PowerShell) ----
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(5000); if ($t.IsCompleted) { $t.Result } }
[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.IInputStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
# called through reflection: PowerShell can't match the WinRT stream to the overload by itself
$AsRead = [System.IO.WindowsRuntimeStreamExtensions].GetMethod('AsStreamForRead', [Type[]]@([Windows.Storage.Streams.IInputStream]))
$MgrT = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
$mgr = Await ($MgrT::RequestAsync()) $MgrT

function Out-Json($o) { [Console]::Out.WriteLine((ConvertTo-Json -InputObject $o -Compress -Depth 5)); [Console]::Out.Flush() }
function Pick-Session {
  if ($pref) { foreach ($s in $mgr.GetSessions()) { if ($s.SourceAppUserModelId -like "*$pref*") { return $s } } }
  $mgr.GetCurrentSession()
}

$artKey = ''; $artMissing = $false
function Poll-Media {
  $s = Pick-Session
  if (-not $s) { Out-Json @{ t = 'media'; app = ''; title = '' }; return }
  $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $pb = $s.GetPlaybackInfo(); $tl = $s.GetTimelineProperties()
  $playing = "$($pb.PlaybackStatus)" -eq 'Playing'
  $pos = $tl.Position.TotalSeconds
  if ($playing -and $tl.EndTime.TotalSeconds -gt 0) { $pos += ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds }
  $key = '{0}|{1}|{2}' -f $p.Title, $p.Artist, $p.AlbumTitle
  if ($p -and $p.Title -and ($key -ne $script:artKey -or $script:artMissing)) {
    $script:artKey = $key; $script:artMissing = $true
    if ($p.Thumbnail) {
      try {
        $st = Await ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
        $ms = New-Object IO.MemoryStream; $AsRead.Invoke($null, @($st)).CopyTo($ms)
        if ($ms.Length -gt 0) { Out-Json @{ t = 'art'; key = $key; b64 = [Convert]::ToBase64String($ms.ToArray()) }; $script:artMissing = $false }
      } catch {}
    }
  }
  Out-Json @{ t = 'media'; app = "$($s.SourceAppUserModelId)"; title = "$($p.Title)"; artist = "$($p.Artist)"; album = "$($p.AlbumTitle)";
    playing = $playing; pos = [math]::Round([math]::Max(0, $pos), 1); dur = [math]::Round($tl.EndTime.TotalSeconds, 1); key = $key }
}
function Media-Command($c) {
  $s = Pick-Session; if (-not $s) { return }
  $op = switch ($c.cmd) {
    'toggle' { $s.TryTogglePlayPauseAsync() } 'play' { $s.TryPlayAsync() } 'pause' { $s.TryPauseAsync() }
    'next' { $s.TrySkipNextAsync() } 'prev' { $s.TrySkipPreviousAsync() }
    'seek' { $s.TryChangePlaybackPositionAsync([long]([double]$c.sec * 10000000)) }
  }
  if ($op) { [void](Await $op ([bool])) }
}

# ---- per-app volume, grouped by process name ----
$procCache = @{}; $iconsSent = @{}; $idPids = @{}
function Proc-Info([uint32]$procId) {
  if ($procCache.ContainsKey($procId)) { return $procCache[$procId] }
  $info = $null
  try {
    $pr = Get-Process -Id $procId
    $name = if ($pr.Description) { $pr.Description } else { $pr.ProcessName }
    $info = @{ id = ($pr.ProcessName.ToLower() -replace '[^a-z0-9]+', '-').Trim('-'); name = $name; path = $pr.Path }
  } catch {}
  $procCache[$procId] = $info; $info
}
function Poll-Audio {
  $apps = [ordered]@{}; $pids = @{}
  foreach ($x in [DeckAudio.Audio]::Sessions()) {
    if ($x.System) { $i = @{ id = 'system'; name = 'System sounds'; path = $null } } else { $i = Proc-Info $x.Pid; if (-not $i) { continue } }
    if (-not $pids.ContainsKey($i.id)) { $pids[$i.id] = New-Object System.Collections.Generic.List[uint32] }
    $pids[$i.id].Add($x.Pid)
    if (-not $apps.Contains($i.id)) { $apps[$i.id] = @{ id = $i.id; name = $i.name; level = [math]::Round($x.Level, 3); muted = $x.Muted } }
    if (-not $iconsSent.ContainsKey($i.id) -and $i.path) {
      $iconsSent[$i.id] = $true
      try {
        $bmp = ([System.Drawing.Icon]::ExtractAssociatedIcon($i.path)).ToBitmap(); $ms = New-Object IO.MemoryStream
        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); Out-Json @{ t = 'icon'; id = $i.id; png = [Convert]::ToBase64String($ms.ToArray()) }
      } catch {}
    }
  }
  $script:idPids = $pids
  Out-Json @{ t = 'audio'; master = @{ level = [math]::Round([DeckAudio.Audio]::MasterLevel(), 3); muted = [DeckAudio.Audio]::MasterMuted() }; apps = @($apps.Values) }
}
function Audio-Command($c) {
  $level = if ($null -ne $c.level) { [float][math]::Min(1, [math]::Max(0, [double]$c.level)) } else { [float]-1 }
  $mute = if ($null -ne $c.muted) { [int][bool]$c.muted } else { -1 }
  if ($c.op -eq 'master') { [DeckAudio.Audio]::SetMaster($level, $mute); return }
  $isSys = $c.id -eq 'system'
  $p = if ($idPids.ContainsKey($c.id)) { [uint32[]]$idPids[$c.id].ToArray() } else { [uint32[]]@() }
  if ($isSys -or $p.Count) { [DeckAudio.Audio]::Set($p, $isSys, $level, $mute) }
}

# ---- loop: commands as they arrive, media every second, volumes every 1.5 s ----
$in = New-Object IO.StreamReader([Console]::OpenStandardInput())
$read = $in.ReadLineAsync(); $tick = 0
while ($true) {
  if ($read.IsCompleted) {
    $line = $read.Result; if ($null -eq $line) { break }
    try { $c = $line | ConvertFrom-Json; if ($c.op -eq 'media') { Media-Command $c; Start-Sleep -Milliseconds 300; Poll-Media } else { Audio-Command $c; Poll-Audio } }
    catch { Out-Json @{ t = 'err'; msg = "$_" } }
    $read = $in.ReadLineAsync(); continue
  }
  try { if ($tick % 4 -eq 0) { Poll-Media } } catch { Out-Json @{ t = 'err'; msg = "media: $_" } }
  try { if ($tick % 6 -eq 0) { Poll-Audio } } catch { Out-Json @{ t = 'err'; msg = "audio: $_" } }
  $tick++; Start-Sleep -Milliseconds 250
}
