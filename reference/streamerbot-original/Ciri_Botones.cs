// =====================================================================
//  Ciri - Botones  (un solo codigo para todos los botones del Stream Deck)
//  El boton se elige por el NOMBRE de la accion:
//    "Ciri - QR"              -> codigo QR (Linktree + Discord)
//    "Ciri - QR Discord"      -> solo Discord
//    "Ciri - Suscribete"      -> tarjeta "Unete a la manada"
//    "Ciri - Clip"            -> "Clipea eso!"
//    "Ciri - Contador +1"     -> suma 1 al contador de muertes
//    "Ciri - Contador -1"     -> resta 1
//    "Ciri - Contador Reset"  -> lo pone a 0
//  Texto opcional: anade un argumento "ciriText" (Set Argument) antes del codigo.
// =====================================================================
using System;
using System.Text;

public class CPHInline
{
    public bool Execute()
    {
        string name = (args.ContainsKey("actionName") ? args["actionName"].ToString() : "").ToLowerInvariant();
        string text = args.ContainsKey("ciriText") && args["ciriText"] != null ? args["ciriText"].ToString() : "";
        string type = null; int amount = 0;

        if (name.Contains("contador"))
        {
            string label = text != "" ? text : "MUERTES";
            string key = "ciriContador_" + label.ToLowerInvariant().Replace(" ", "_");
            int n = CPH.GetGlobalVar<int>(key, true);
            if (name.Contains("reset")) n = 0;
            else if (name.Contains("-1")) n = Math.Max(0, n - 1);
            else n = n + 1;
            CPH.SetGlobalVar(key, n, true);
            type = "contador"; amount = n; text = label;
        }
        else if (name.Contains("qr")) { type = "qr"; if (name.Contains("discord")) text = "discord"; else if (name.Contains("link")) text = "linktree"; }
        else if (name.Contains("suscri") || name.Contains("sigue")) type = "suscribete";
        else if (name.Contains("clip")) type = "clip";

        if (type == null) { CPH.LogInfo("[Ciri] Boton sin tipo: " + name); return true; }

        var sb = new StringBuilder("{");
        P(sb, "overlay", "ciri-alertas"); P(sb, "type", type); P(sb, "platform", "twitch"); P(sb, "message", text);
        sb.Append("\"amount\":").Append(amount).Append("}");
        CPH.WebsocketBroadcastJson(sb.ToString());
        CPH.LogInfo("[Ciri] Boton " + name + " -> " + sb);
        return true;
    }
    void P(StringBuilder sb, string k, string v)
    {
        var o = new StringBuilder();
        foreach (char c in (v ?? "")) { if (c == '"') o.Append("\\\""); else if (c == '\\') o.Append("\\\\"); else if (c >= 32) o.Append(c); }
        sb.Append("\"").Append(k).Append("\":\"").Append(o).Append("\",");
    }
}
