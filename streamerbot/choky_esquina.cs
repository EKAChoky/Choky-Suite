using System;

// Choky Studio · Cambia la esquina de las alertas.
// Uso: !esquina derecha  |  !esquina izquierda  |  !esquina (sin nada = alterna)
// Como comando del chat, solo la pueden usar el broadcaster y los moderadores (lo comprueba el propio código).
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        string lado = "";
        if (args.ContainsKey("lado") && args["lado"] != null) lado = args["lado"].ToString();
        else if (args.ContainsKey("rawInput") && args["rawInput"] != null) lado = args["rawInput"].ToString();
        lado = lado.Trim().ToLower().Replace("\"", "");
        CPH.WebsocketBroadcastJson("{\"choky\":\"corner\",\"side\":\"" + lado + "\"}");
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
