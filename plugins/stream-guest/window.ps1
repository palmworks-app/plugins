# Claude's window for a guest on a stream. 'start' shapes it to the guest's box and zooms in until viewers can read the words. 'end' puts back
# the window and the normal zoom (100%). Only Claude's own window is touched: not Windows' settings, and no other program.
# The app has no other way to zoom from outside, so this presses its own zoom keys, and only while its window is in front.
# Prints one line of JSON. 'start' says where the window was; give that back to 'end'.
param(
  [ValidateSet('start', 'end', 'measure')][string]$Action = 'start',
  # left,top,width,height, and 1 if it filled the screen.
  [string]$Place = '',
  # The guest's box on the stream, in the stream's own pixels (1920 x 1080), and how tall the letters should come out there.
  [int]$BoxWide = 922,
  [int]$BoxTall = 606,
  [int]$Letters = 22
)

$ErrorActionPreference = 'Stop'
$answer = [ordered]@{ done = $false; place = ''; problem = $null }

try {
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class Guest {
  [StructLayout(LayoutKind.Sequential)] public struct Box { public int Left, Top, Right, Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct Screen { public int Size; public Box All, Work; public uint Flags; }
  [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr how);
  [DllImport("user32.dll")] public static extern uint GetDpiForWindow(IntPtr window);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr window);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr window);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int how);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int w, int h, uint flags);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Box box);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr window, uint how);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr screen, ref Screen info);
  [DllImport("user32.dll")] static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
  public static Box Where(IntPtr window) { Box box; GetWindowRect(window, out box); return box; }
  public static Box Work(IntPtr window) { var s = new Screen(); s.Size = Marshal.SizeOf(s); GetMonitorInfo(MonitorFromWindow(window, 2), ref s); return s.Work; }
  // Whether Ctrl, Shift, Alt or Windows is being held: those keys and these would mix.
  public static bool IsHeld() { foreach (int key in new[] { 0x10, 0x11, 0x12, 0x5B, 0x5C }) if (GetAsyncKeyState(key) < 0) return true; return false; }
  public static void Ctrl(byte key) {
    keybd_event(0x11, 0, 0, UIntPtr.Zero); keybd_event(key, 0, 0, UIntPtr.Zero);
    keybd_event(key, 0, 2, UIntPtr.Zero); keybd_event(0x11, 0, 2, UIntPtr.Zero);
  }
}
'@
  $null = [Guest]::SetThreadDpiAwarenessContext([IntPtr](-4)) # real pixels
  $app = (Get-Process -Name 'claude' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1).MainWindowHandle
  $edge = 8 # Windows' see-through edge, at the sides and the bottom

  # Each press of Ctrl and + is one step of about 10%. Back to 100% first, so it always ends at the same size.
  function Set-Zoom([int]$steps) {
    if ([Guest]::GetForegroundWindow() -ne $app) { $null = [Guest]::SetForegroundWindow($app); Start-Sleep -Milliseconds 300 }
    for ($n = 0; $n -lt 20 -and [Guest]::IsHeld(); $n++) { Start-Sleep -Milliseconds 100 }
    foreach ($key in @(0x30) + @(0xBB) * $steps) {
      if ([Guest]::GetForegroundWindow() -ne $app) { return $false }
      [Guest]::Ctrl([byte]$key)
      Start-Sleep -Milliseconds 120
    }
    $true
  }

  if (-not $app) { $answer.problem = 'closed' }
  elseif ($Action -eq 'end') {
    if ($Place -match '^-?\d+,-?\d+,\d+,\d+,[01]$') {
      $x, $y, $w, $h, $full = $Place -split ',' | ForEach-Object { [int]$_ }
      if ([Guest]::IsZoomed($app) -or [Guest]::IsIconic($app)) { $null = [Guest]::ShowWindow($app, 9); Start-Sleep -Milliseconds 150 }
      $null = [Guest]::SetWindowPos($app, [IntPtr]::Zero, $x, $y, $w, $h, 4)
      if ($full) { $null = [Guest]::ShowWindow($app, 3) }
    }
    if (Set-Zoom 0) { $answer.done = $true } else { $answer.problem = 'not-in-front' }
  } else {
    # As big as fits on this screen, in the shape of the box.
    $work = [Guest]::Work($app)
    $tall = $work.Bottom - $work.Top; $wide = [int]($tall * $BoxWide / $BoxTall)
    if ($wide -gt $work.Right - $work.Left) { $wide = $work.Right - $work.Left; $tall = [int]($wide * $BoxTall / $BoxWide) }
    # Claude's words are 16 tall. The stream shows the window this much smaller, so it's zoomed in by that much and a bit more.
    $zoom = ($Letters / 16) * ($wide / $BoxWide) / ([Guest]::GetDpiForWindow($app) / 96)
    $steps = [Math]::Max(0, [Math]::Min(12, [Math]::Round([Math]::Log([Math]::Max(1, $zoom)) / [Math]::Log(1.2) * 2)))
    if ($Action -eq 'measure') { $answer.done = $true; $answer.place = "$wide x $tall, $steps steps" }
    else {
      $full = [int][Guest]::IsZoomed($app)
      if ($full -or [Guest]::IsIconic($app)) { $null = [Guest]::ShowWindow($app, 9); Start-Sleep -Milliseconds 200 }
      $was = [Guest]::Where($app)
      $answer.place = "$($was.Left),$($was.Top),$($was.Right - $was.Left),$($was.Bottom - $was.Top),$full"
      $null = [Guest]::SetWindowPos($app, [IntPtr]::Zero, $work.Left - $edge, $work.Top, $wide + 2 * $edge, $tall + $edge, 4)
      if (Set-Zoom $steps) { $answer.done = $true } else { $answer.problem = 'not-in-front' }
    }
  }
} catch { $answer.problem = 'failed' }

[Console]::Out.WriteLine(($answer | ConvertTo-Json -Compress))
