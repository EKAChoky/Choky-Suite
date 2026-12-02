using System;
using System.IO;
using System.Text;

// Créditos del directo — REINICIAR
// Va en la acción "Créditos - Reiniciar" (triggers: inicio de directo en Twitch, YouTube y Kick).
// Si la sesión anterior lleva más de 45 minutos sin actividad (o está vacía), la guarda en "historial" y empieza de cero.
// Así, si las otras plataformas arrancan unos minutos después o se cae el directo y vuelves, no se borra nada.
// Si la ejecutas a mano con el argumento forzar = true, reinicia siempre.
public class CPHInline
{
    const string Carpeta = @"D:\ChokyStream\creditos";
    const double MinutosSinActividad = 45;

    public bool Execute()
    {
        Directory.CreateDirectory(Carpeta);
        string log = Path.Combine(Carpeta, "sesion.txt");
        bool forzar = args.ContainsKey("forzar") && args["forzar"] != null && args["forzar"].ToString().ToLowerInvariant() == "true";

        if (File.Exists(log))
        {
            bool vacia = new FileInfo(log).Length < 8;
            bool vieja = (DateTime.Now - File.GetLastWriteTime(log)).TotalMinutes >= MinutosSinActividad;
            if (!forzar && !vieja && !vacia) return true;
            if (vacia) File.Delete(log);
            else
            {
                string stamp = File.GetLastWriteTime(log).ToString("yyyy-MM-dd_HH-mm");
                string hist = Path.Combine(Carpeta, "historial");
                Directory.CreateDirectory(hist);
                File.Move(log, Path.Combine(hist, "sesion-" + stamp + "-" + Guid.NewGuid().ToString("N").Substring(0, 4) + ".txt"));
            }
        }
        File.WriteAllText(Path.Combine(Carpeta, "creditos-data.js"), "window.CREDITOS={};", new UTF8Encoding(false));
        return true;
    }
}
