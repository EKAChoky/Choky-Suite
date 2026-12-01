using System;
using Newtonsoft.Json;

// Choky Studio · Saca una alerta con los datos que le pases (por ejemplo desde otra acción o integración).
// Argumentos (Set Argument antes de este código): type (follow, sub, raid, bits, tip…), user, amount, message, platform (tw, yt, kick)
// Si no pones "user", usa el nombre de quien disparó la acción.
public class CPHInline
{
    public bool Execute()
    {
        string Get(string k, string def) { return (args.ContainsKey(k) && args[k] != null) ? args[k].ToString() : def; }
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
}
