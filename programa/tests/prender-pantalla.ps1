# Prende la pantalla antes de la prueba de avisos (0.11.3), con una entrada de verdad: el mouse se
# mueve un píxel y vuelve (SendInput). Con la pantalla apagada Windows no muestra los avisos (van
# derecho al centro de notificaciones) y la prueba falla con "NO APARECIÓ EN PANTALLA".
#
# Reubicar el puntero (SetCursorPos, lo que se hacía hasta la 0.11.2) no alcanza si la máquina lleva
# sin usarse más que el tiempo de apagado de la pantalla: no cuenta como uso, la prende un rato y se
# vuelve a apagar. Pasó el 05-12-2026: con 55 minutos sin tocar la máquina, la prueba dio 2 de 4
# moviendo el puntero así, y 0 de 4 dos veces más; con esto, 4 de 4. Esto sí cuenta como uso: la
# cuenta de inactividad vuelve a cero y la pantalla queda prendida hasta su próximo apagado (con
# corriente, en esta máquina, 30 minutos).
#
# Uso, desde programa/:  powershell -NoProfile -ExecutionPolicy Bypass -File tests/prender-pantalla.ps1
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class PrenderPantalla {
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT { public int dx, dy; public uint mouseData, dwFlags, time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public MOUSEINPUT mi; }   // 40 bytes en 64 bits
  [DllImport("user32.dll", SetLastError = true)] public static extern uint SendInput(uint n, INPUT[] entradas, int tam);
  [StructLayout(LayoutKind.Sequential)] public struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LASTINPUTINFO lii);
  public static uint Mover(int dx) {
    var e = new INPUT[1]; e[0].type = 0; e[0].mi.dx = dx; e[0].mi.dy = 0; e[0].mi.dwFlags = 0x0001;   // MOUSEEVENTF_MOVE, relativo
    return SendInput(1, e, Marshal.SizeOf(typeof(INPUT)));
  }
  public static long Quieto() {
    var l = new LASTINPUTINFO(); l.cbSize = 8; GetLastInputInfo(ref l);
    return ((long)(uint)Environment.TickCount - l.dwTime) / 1000;
  }
}
"@
$antes = [PrenderPantalla]::Quieto()
$ida = [PrenderPantalla]::Mover(1); Start-Sleep -Milliseconds 150; $vuelta = [PrenderPantalla]::Mover(-1)
$despues = [PrenderPantalla]::Quieto()
if ($ida -ne 1 -or $vuelta -ne 1) {
  Write-Output "NO SE PUDO: Windows no aceptó el movimiento del mouse (SendInput devolvió $ida y $vuelta)."
  exit 1
}
Write-Output "Pantalla prendida: la máquina estaba sin usarse desde hacía $antes s; ahora, $despues s."
