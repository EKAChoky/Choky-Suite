using System;

// Choky Studio · Cambia la esquina de las alertas.
// Uso: !esquina derecha  |  !esquina izquierda  |  !esquina (sin nada = alterna)
public class CPHInline
{
    public bool Execute()
    {
        string lado = "";
        if (args.ContainsKey("lado") && args["lado"] != null) lado = args["lado"].ToString();
        else if (args.ContainsKey("rawInput") && args["rawInput"] != null) lado = args["rawInput"].ToString();
        lado = lado.Trim().ToLower().Replace("\"", "");
        CPH.WebsocketBroadcastJson("{\"choky\":\"corner\",\"side\":\"" + lado + "\"}");
        return true;
    }
}
