// =====================================================================
//  Ciri - Pistas de audio  (ordena las pistas de grabacion de OBS)
//    Pista 1 = GENERAL (todo, lo que va al stream)
//    Pista 2 = MICRO   (solo tu voz limpia)
//    Pista 3 = JUEGO   (solo el audio del juego)
//  Se ejecuta a mano (Test Trigger). Escribe en el log que hizo con cada fuente.
// =====================================================================
using System;
using System.Collections.Generic;

public class CPHInline
{
    const string MIC = "Captura de entrada audio";
    static readonly string[] JUEGO = { "juego", "game", "xbox", "consola", "capturadora", "signal", "dispositivo de captura" };

    static readonly string[] CON_AUDIO = { "wasapi_input_capture", "wasapi_output_capture", "wasapi_process_output_capture",
        "game_capture", "dshow_input", "ffmpeg_source", "vlc_source", "browser_source" };

    public bool Execute()
    {
        string r = CPH.ObsSendRaw("GetInputList", "{}") ?? "";
        var nombres = Valores(r, "\"inputName\"");
        var tipos = Valores(r, "\"inputKind\"");
        CPH.LogInfo("[Ciri] Pistas: " + nombres.Count + " fuentes en OBS" + (nombres.Count == 0 ? " -> " + r.Substring(0, Math.Min(300, r.Length)) : ""));
        for (int i = 0; i < nombres.Count; i++)
        {
            string n = nombres[i], k = i < tipos.Count ? tipos[i] : "";
            string lower = n.ToLowerInvariant();
            bool esMic = n == MIC;
            bool esJuego = k == "game_capture";
            foreach (var j in JUEGO) if (lower.Contains(j)) esJuego = true;
            // solo los tipos de fuente que pueden tener audio (asi OBS no devuelve errores)
            if (Array.IndexOf(CON_AUDIO, k) < 0) continue;
            string p2 = esMic ? "true" : "false";
            string p3 = esJuego && !esMic ? "true" : "false";
            CPH.ObsSendRaw("SetInputAudioTracks", "{\"inputName\":\"" + E(n) + "\",\"inputAudioTracks\":{\"1\":true,\"2\":" + p2 + ",\"3\":" + p3 + ",\"4\":false,\"5\":false,\"6\":false}}");
            CPH.LogInfo("[Ciri]   " + n + " [" + k + "] -> pistas 1" + (p2 == "true" ? "+2 (MICRO)" : "") + (p3 == "true" ? "+3 (JUEGO)" : ""));
        }
        return true;
    }

    List<string> Valores(string json, string clave)
    {
        var l = new List<string>(); int i = 0;
        while ((i = json.IndexOf(clave, i)) >= 0)
        {
            i += clave.Length;
            int c = json.IndexOf(':', i); if (c < 0) break;
            i = json.IndexOf('"', c); if (i < 0) break; i++;
            int f = i;
            while (f < json.Length && !(json[f] == '"' && json[f - 1] != '\\')) f++;
            l.Add(json.Substring(i, f - i).Replace("\\\"", "\"")); i = f;
        }
        return l;
    }
    string E(string s) { return (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\""); }
}
