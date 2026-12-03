using System;
using Newtonsoft.Json;

// Choky Studio · Saca una alerta con los datos que le pases (por ejemplo desde otra acción o integración).
// Como comando del chat, solo la pueden usar el broadcaster y los moderadores (lo comprueba el propio código).
// Argumentos (Set Argument antes de este código): type (follow, sub, raid, bits, tip…), user, amount, message, platform (tw, yt, kick)
// Si no pones "user", usa el nombre de quien disparó la acción.
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        var data = new {
            choky = "alert",
            type = Get("type", "follow"),
            user = Get("user", Get("userName", "Alguien")),
            amount = Get("amount", ""),
            message = Get("message", ""),
            platform = Get("platform", "tw")
        };
        CPH.WebsocketBroadcastJson(JsonConvert.SerializeObject(data));
        return true;
    }
    // v4.7: método normal (antes era una función local de C# 7: no compilaba en todos los Streamer.bot)
    private string Get(string k, string def) { return (args.ContainsKey(k) && args[k] != null) ? args[k].ToString() : def; }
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
