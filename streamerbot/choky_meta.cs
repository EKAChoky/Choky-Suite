using System;

// Choky Studio · Meta. Uso en el chat: !meta 135   (pone el número actual)   o   !meta 135 200   (actual y objetivo)
// La barra de Meta en OBS se pone al día al instante. Si no la usas, la barra cuenta sola los follows/subs que llegan.
public class CPHInline
{
    public bool Execute()
    {
        string raw = (args.ContainsKey("rawInput") && args["rawInput"] != null) ? args["rawInput"].ToString().Trim() : "";
        string[] p = raw.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
        int actual, objetivo;
        if (p.Length < 1 || !int.TryParse(p[0], out actual)) return false;
        string json = "{\"choky\":\"goal\",\"current\":" + actual;
        if (p.Length > 1 && int.TryParse(p[1], out objetivo)) json += ",\"target\":" + objetivo;
        CPH.WebsocketBroadcastJson(json + "}");
        return true;
    }
}
