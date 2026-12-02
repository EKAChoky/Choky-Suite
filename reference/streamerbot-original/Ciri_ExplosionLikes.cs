// Ciri - Explosion de likes: manita gigante en el centro + explosion de likes.
// Opcional: argumento "message" para cambiar el texto ("¡DALE LIKE!").
using System;

public class CPHInline
{
    public bool Execute()
    {
        string msg = args.ContainsKey("message") && args["message"] != null ? args["message"].ToString().Replace("\\", "\\\\").Replace("\"", "\\\"") : "";
        CPH.WebsocketBroadcastJson("{\"overlay\":\"ciri-alertas\",\"type\":\"likebomb\",\"message\":\"" + msg + "\"}");
        return true;
    }
}
