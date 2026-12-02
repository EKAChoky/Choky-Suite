using System;
using System.Text;

// Choky Studio · Contador de retos / muertes (v4.3)
// Chat (solo tú y tus moderadores):  !muerte  → +1 · !muerte -1 → −1 · !muerte 7 → pone 7 · !muerte reset → 0
//                                     !reto    → lo mismo con el contador «RETOS»
// Stream Deck / otra acción: argumento "retoAccion" = +1, -1, reset o un número; "ciriText" = nombre del contador (por defecto MUERTES).
// Usa la MISMA variable que tus acciones «Ciri - Contador +1 / -1 / Reset» (ciriContador_muertes), así que los botones viejos,
// este comando y el «Contador de retos» de Choky Studio siempre marcan el mismo número.
// El número se guarda en Streamer.bot (variable persistente): sigue igual en el próximo directo.
public class CPHInline
{
    // true  = también lo ve tu overlay viejo (D:/ChokyStream/03_Alertas/alertas.html), que enseña su contador 6 s abajo a la izquierda.
    // false = solo el «Contador de retos» de Choky Studio (así no sale dos veces). Tus botones «Ciri - Contador» siguen avisando al viejo.
    const bool AvisarOverlayViejo = false;

    public bool Execute()
    {
        if (!Permitido()) return false;
        string cmd = Arg("command").Trim().TrimStart('!').ToLowerInvariant();
        string label = Arg("ciriText") != "" ? Arg("ciriText") : (cmd.StartsWith("reto") ? "RETOS" : "MUERTES");
        label = label.Trim().ToUpperInvariant();
        string key = "ciriContador_" + label.ToLowerInvariant().Replace(" ", "_");
        string op = (Arg("input0") != "" ? Arg("input0") : Arg("retoAccion")).Trim().ToLowerInvariant();
        int n = CPH.GetGlobalVar<int>(key, true), v;
        if (op == "" || op == "+1" || op == "+" || op == "mas" || op == "más") n = n + 1;
        else if (op == "-1" || op == "-" || op == "menos") n = Math.Max(0, n - 1);
        else if (op == "reset" || op == "reiniciar" || op == "cero") n = 0;
        else if (int.TryParse(op.TrimStart('+'), out v)) n = op.StartsWith("+") ? n + v : Math.Max(0, v);
        else n = n + 1;
        CPH.SetGlobalVar(key, n, true);
        var sb = new StringBuilder("{");
        if (AvisarOverlayViejo) { P(sb, "overlay", "ciri-alertas"); P(sb, "type", "contador"); P(sb, "platform", "twitch"); P(sb, "message", label); sb.Append("\"amount\":").Append(n).Append("}"); }
        else { P(sb, "choky", "reto"); P(sb, "label", label); sb.Append("\"value\":").Append(n).Append("}"); }
        CPH.WebsocketBroadcastJson(sb.ToString());
        CPH.LogInfo("Choky Studio: contador " + label + " = " + n);
        return true;
    }
    void P(StringBuilder sb, string k, string v)
    {
        var o = new StringBuilder();
        foreach (char c in (v ?? "")) { if (c == '"') o.Append("\\\""); else if (c == '\\') o.Append("\\\\"); else if (c >= 32) o.Append(c); }
        sb.Append("\"").Append(k).Append("\":\"").Append(o).Append("\",");
    }
    // Solo tú (broadcaster) y tus moderadores cuando se usa como comando del chat.
    // Si no viene de un comando (Stream Deck, atajo de teclado, otra acción o integración), se permite.
    private bool Permitido()
    {
        if (Arg("command") == "" && Arg("commandId") == "") return true;
        string user = Arg("userName"), uid = Arg("userId");
        if (user == "" && uid == "") return true;
        foreach (string k in new[] { "isBroadcaster", "isOwner", "isModerator", "isMod" })
            if (Arg(k).ToLower() == "true") return true;
        string tipo = Arg("userType").ToLower();
        if (tipo == "broadcaster" || tipo == "owner" || tipo == "moderator" || tipo == "mod") return true;
        if (uid != "" && (uid == Arg("broadcastUserId") || uid == Arg("broadcasterUserId"))) return true;
        foreach (string k in new[] { "broadcastUserName", "broadcastUser", "broadcasterUserName" })
            if (Arg(k) != "" && user.ToLower() == Arg(k).ToLower()) return true;
        CPH.LogInfo("Choky Studio: " + user + " no tiene permiso para este comando (solo broadcaster y moderadores).");
        return false;
    }
    private string Arg(string k) { return (args.ContainsKey(k) && args[k] != null) ? args[k].ToString() : ""; }
}
