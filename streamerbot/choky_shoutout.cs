using System;
using System.Net;
using System.Text.RegularExpressions;
using Newtonsoft.Json;

// Choky Studio · Shoutout (v4.3). Uso en el chat: !so NOMBRE   (también !so @NOMBRE)
//   La plataforma sale sola del chat donde lo escribes (Twitch, Kick o YouTube).
//   Para otra plataforma: !so kick NOMBRE · !so tw NOMBRE · !so yt NOMBRE
// Como comando del chat, solo la pueden usar el broadcaster y los moderadores (lo comprueba el propio código).
// También vale con el trigger Raid (Twitch o Kick): saca la tarjeta de quien te hace el raid, con su foto.
// Foto de perfil: Twitch siempre; Kick si su web responde; YouTube solo si el evento la trae. Si no hay foto, salen las iniciales.
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        string plataforma = Plataforma();
        string user = Arg("input0").Trim().TrimStart('@');
        string p2 = Normaliza(user);
        if (p2 != "" && Arg("input1") != "") { plataforma = p2; user = Arg("input1").Trim().TrimStart('@'); }
        if (user == "" && Arg("command") == "") user = Primero("raider", "fromUserName", "user", "userName");   // desde un raid
        if (string.IsNullOrEmpty(user)) return false;
        string avatar = "";
        try
        {
            if (plataforma == "tw")
            {
                var info = CPH.TwitchGetExtendedUserInfoByLogin(user.ToLowerInvariant());
                if (info != null) { avatar = info.ProfileImageUrl ?? ""; if (!string.IsNullOrEmpty(info.UserName)) user = info.UserName; }
            }
            else if (plataforma == "kick") avatar = FotoKick(user);
            else if (plataforma == "yt" && Arg("input0") == "") avatar = Primero("userProfileImageUrl", "profileImageUrl", "userProfileUrl");
        }
        catch (Exception) { }  // sin foto: la tarjeta pone las iniciales
        CPH.WebsocketBroadcastJson(JsonConvert.SerializeObject(new { choky = "shoutout", user = user, platform = plataforma, avatar = avatar }));
        return true;
    }
    // plataforma del chat donde se escribió el comando (o del evento que lanzó la acción)
    private string Plataforma()
    {
        string s = (Arg("commandSource") + " " + Arg("eventSource") + " " + Arg("__source") + " " + Arg("platform")).ToLowerInvariant();
        if (s.Trim() == "") { try { s = CPH.GetEventType().ToString().ToLowerInvariant(); } catch (Exception) { } }
        if (s.Contains("kick")) return "kick";
        if (s.Contains("youtube")) return "yt";
        return "tw";
    }
    private static string Normaliza(string p)
    {
        p = (p ?? "").ToLowerInvariant();
        if (p == "tw" || p == "twitch") return "tw";
        if (p == "kick" || p == "kk") return "kick";
        if (p == "yt" || p == "youtube") return "yt";
        return "";
    }
    // foto de un canal de Kick (web pública de Kick; si no responde en 4 s, sin foto)
    private string FotoKick(string slug)
    {
        try
        {
            var req = (HttpWebRequest)WebRequest.Create("https://kick.com/api/v2/channels/" + Uri.EscapeDataString(slug.ToLowerInvariant()));
            req.Timeout = 4000; req.UserAgent = "Mozilla/5.0"; req.Accept = "application/json";
            using (var res = req.GetResponse())
            using (var rd = new System.IO.StreamReader(res.GetResponseStream()))
            {
                var m = Regex.Match(rd.ReadToEnd(), "\"profile_pic\"\\s*:\\s*\"([^\"]+)\"");
                if (m.Success) return m.Groups[1].Value.Replace("\\/", "/");
            }
        }
        catch (Exception) { }
        return "";
    }
    private string Primero(params string[] ks) { foreach (var k in ks) if (Arg(k) != "") return Arg(k); return ""; }
    // Solo tú (broadcaster) y tus moderadores cuando se usa como comando del chat.
    // Si no viene de un comando (Stream Deck, atajo de teclado, raid, otra acción o integración), se permite.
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
