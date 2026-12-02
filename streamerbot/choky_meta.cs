using System;

// Choky Studio · Meta. Uso en el chat: !meta 135   (pone el número actual)   o   !meta 135 200   (actual y objetivo)
// Como comando del chat, solo la pueden usar el broadcaster y los moderadores (lo comprueba el propio código).
// La barra de Meta en OBS se pone al día al instante. Si no la usas, la barra cuenta sola los follows/subs que llegan.
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        string raw = (args.ContainsKey("rawInput") && args["rawInput"] != null) ? args["rawInput"].ToString().Trim() : "";
        string[] p = raw.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
        int actual, objetivo;
        if (p.Length < 1 || !int.TryParse(p[0], out actual)) return false;
        string json = "{\"choky\":\"goal\",\"current\":" + actual;
        if (p.Length > 1 && int.TryParse(p[1], out objetivo)) json += ",\"target\":" + objetivo;
        CPH.WebsocketBroadcastJson(json + "}");
        return true;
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
