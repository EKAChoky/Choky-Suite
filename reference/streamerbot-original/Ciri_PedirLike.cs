// Ciri - Pedir like: muestra la tarjeta "¡DALE LIKE!" en el overlay.
// Accion "Ciri - Pedir like" -> Sub-Action -> Core -> C# -> Execute C# Code
// Opcional: anade un argumento "message" para cambiar el texto de abajo.
using System;

public class CPHInline
{
    public bool Execute()
    {
        string msg = args.ContainsKey("message") && args["message"] != null ? args["message"].ToString().Replace("\\", "\\\\").Replace("\"", "\\\"") : "";
        CPH.WebsocketBroadcastJson("{\"overlay\":\"ciri-alertas\",\"type\":\"like\",\"message\":\"" + msg + "\"}");
        return true;
    }
}
