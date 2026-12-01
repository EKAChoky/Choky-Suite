using System;
using Newtonsoft.Json;

// Choky Studio · Shoutout. Uso en el chat: !so NOMBRE   (también vale !so @NOMBRE)
// Saca la tarjeta de Shoutout de la pestaña Stream en OBS, con la foto de perfil si es de Twitch.
// Opcional: cambia "plataforma" a "kick" o "yt" si haces shoutouts en otra plataforma.
public class CPHInline
{
    public bool Execute()
    {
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
}
