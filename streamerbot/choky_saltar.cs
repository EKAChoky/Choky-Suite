using System;

// Choky Studio · Corta la alerta que está saliendo y pasa a la siguiente de la cola.
public class CPHInline
{
    public bool Execute()
    {
        CPH.WebsocketBroadcastJson("{\"choky\":\"skip\"}");
        return true;
    }
}
