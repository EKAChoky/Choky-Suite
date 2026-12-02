using System;
using Newtonsoft.Json;

// Choky Studio · Shoutout. Uso en el chat: !so NOMBRE   (también vale !so @NOMBRE)
// Como comando del chat, solo la pueden usar el broadcaster y los moderadores (lo comprueba el propio código).
// Saca la tarjeta de Shoutout de la pestaña Stream en OBS, con la foto de perfil si es de Twitch.
// Opcional: cambia "plataforma" a "kick" o "yt" si haces shoutouts en otra plataforma.
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        string plataforma = "tw";
        string user = (args.ContainsKey("input0") && args["input0"] != null) ? args["input0"].ToString().Trim().TrimStart('@') : "";
        if (string.IsNullOrEmpty(user)) return false;
        string avatar = "";
        if (plataforma == "tw")
        {
            try
            {
                var info = CPH.TwitchGetExtendedUserInfoByLogin(user);
                if (info != null) { avatar = info.ProfileImageUrl ?? ""; if (!string.IsNullOrEmpty(info.UserName)) user = info.UserName; }
            }
            catch (Exception) { }  // sin foto: la tarjeta pone las iniciales
        }
        CPH.WebsocketBroadcastJson(JsonConvert.SerializeObject(new { choky = "shoutout", user = user, platform = plataforma, avatar = avatar }));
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
