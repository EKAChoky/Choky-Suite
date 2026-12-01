using System;

// Choky Studio · Saca una alerta de prueba.
// Uso: !probar follow | sub | resub | gift | giftbomb | bits | raid | superchat | supersticker | member | giftmember | kicks | tip
// Opcional, la plataforma al final: !probar sub kick   (tw = Twitch, yt = YouTube, kick = Kick)
public class CPHInline
{
    public bool Execute()
    {
        string raw = (args.ContainsKey("rawInput") && args["rawInput"] != null) ? args["rawInput"].ToString().Trim().ToLower() : "";
        string[] p = raw.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
        string tipo = p.Length > 0 ? p[0].Replace("\"", "") : "follow";
        string plat = p.Length > 1 ? p[1].Replace("\"", "") : "tw";
        CPH.WebsocketBroadcastJson("{\"choky\":\"test\",\"type\":\"" + tipo + "\",\"platform\":\"" + plat + "\"}");
        return true;
    }
}
