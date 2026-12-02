// =====================================================================
//  Ciri - Otros canales: vigila los suscriptores de @ChokyPlay, @chokyvlogs
//  y @CosasdeOtrosGames con la API de YouTube y lanza la alerta si suben.
//  Trigger: Core > Timed Actions (cada 60 s).
//  Necesita la variable global persistente "ytApiKey" con tu clave de la API.
// =====================================================================
using System;
using System.Net;
using System.Text;

public class CPHInline
{
    // handle de YouTube -> tipo de alerta
    string[][] CANALES = new string[][] {
        new string[] { "@ChokyPlay",          "subplay"  },
        new string[] { "@chokyvlogs",         "subvlogs" },
        new string[] { "@CosasdeOtrosGames",  "subcog"   },
    };

    public bool Execute()
    {
        string key = CPH.GetGlobalVar<string>("ytApiKey", true);
        if (string.IsNullOrEmpty(key)) { CPH.LogWarn("[Ciri] Falta la variable global ytApiKey"); return true; }

        foreach (var c in CANALES)
        {
            try
            {
                string url = "https://www.googleapis.com/youtube/v3/channels?part=statistics&forHandle="
                             + Uri.EscapeDataString(c[0]) + "&key=" + key;
                string json;
                using (var wc = new WebClient()) { wc.Encoding = Encoding.UTF8; json = wc.DownloadString(url); }

                long now = SubCount(json);
                if (now < 0) { CPH.LogWarn("[Ciri] Sin datos para " + c[0]); continue; }

                string varName = "ciriSubs_" + c[1];
                long before = CPH.GetGlobalVar<long>(varName, true);
                CPH.SetGlobalVar(varName, now, true);

                // La primera vez solo guarda el numero. Despues, alerta si sube.
                if (before > 0 && now > before)
                {
                    CPH.WebsocketBroadcastJson("{\"overlay\":\"ciri-alertas\",\"type\":\"" + c[1] + "\",\"platform\":\"youtube\",\"amount\":" + now + ",\"count\":" + (now - before) + "}");
                    CPH.LogInfo("[Ciri] " + c[0] + " " + before + " -> " + now);
                }
            }
            catch (Exception ex) { CPH.LogWarn("[Ciri] Error con " + c[0] + ": " + ex.Message); }
        }
        return true;
    }

    // Lee "subscriberCount": "123" del JSON sin librerias extra
    long SubCount(string json)
    {
        int i = json.IndexOf("\"subscriberCount\"");
        if (i < 0) return -1;
        i = json.IndexOf(':', i) + 1;
        var d = new StringBuilder();
        for (; i < json.Length; i++)
        {
            char ch = json[i];
            if (char.IsDigit(ch)) d.Append(ch);
            else if (d.Length > 0) break;
        }
        long v; return long.TryParse(d.ToString(), out v) ? v : -1;
    }
}
