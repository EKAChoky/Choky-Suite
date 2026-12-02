// =====================================================================
//  Ciri - Alertas  (Streamer.bot -> overlay alertas.html)
//  Una sola accion para Twitch, YouTube y Kick.
//  Pega este codigo en: Accion "Ciri - Alertas" -> Sub-Action -> Core -> C# -> Execute C# Code
// =====================================================================
using System;
using System.Text;
using System.Globalization;

public class CPHInline
{
    public bool Execute()
    {
        string ev = CPH.GetEventType().ToString();   // p.ej. TwitchCheer, YouTubeSuperChat, KickSubscription
        string e = ev.ToLowerInvariant();

        string platform = e.StartsWith("youtube") ? "youtube" : e.StartsWith("kick") ? "kick" : "twitch";
        string type = null;

        // El orden importa (de mas especifico a menos)
        if (e.Contains("reward")) type = "reward";   // canjes de puntos del canal (Twitch / Kick)
        else if (e.Contains("kicksgifted") || e.StartsWith("kickkicks")) type = "kicks";
        else if (e.Contains("newsubscriber")) type = "follow";   // nuevo suscriptor del canal de YouTube
        else if (e.Contains("giftbomb") || e.Contains("massgift") || e.Contains("membershipgift")) type = "giftbomb";
        else if (e.Contains("giftsub")) type = "giftsub";
        else if (e.Contains("supersticker")) type = "supersticker";
        else if (e.Contains("superchat")) type = "superchat";
        else if (e.Contains("cheer")) type = "cheer";
        else if (e.Contains("raid")) type = "raid";
        else if (e.Contains("follow")) type = "follow";
        else if (e.Contains("sub") || e.Contains("sponsor") || e.Contains("milestone")) type = "sub";

        // Pruebas manuales desde Streamer.bot (Ejecutar accion con argumentos ciriType / ciriPlatform)
        if (!string.IsNullOrEmpty(S("ciriType"))) { type = S("ciriType"); platform = S("ciriPlatform") != "" ? S("ciriPlatform") : platform; }

        if (type == null) { CPH.LogInfo("[Ciri] Evento sin alerta: " + ev); return true; }

        // Canjes de voz ("Voz: Robot", "Voz: Ardilla"...): los lleva la accion "Voz - <nombre>" (Voicemod + aviso en pantalla)
        if (type == "reward")
        {
            string rn = S("rewardName", "reward.title", "rewardTitle");
            if (rn.ToLowerInvariant().StartsWith("voz:"))
            {
                string accion = "Voz - " + rn.Substring(4).Trim();
                if (CPH.ActionExists(accion)) { CPH.RunAction(accion, false); CPH.LogInfo("[Ciri] " + rn + " -> " + accion); }
                else CPH.LogInfo("[Ciri] No existe la accion " + accion);
                return true;
            }
        }

        // En Twitch, cada sub de una lluvia tambien llega suelta: la ignoramos para no repetir
        if (type == "giftsub" && B("fromSubBomb", "fromGiftBomb", "isFromBomb")) return true;

        string user = S("user", "userName", "username", "displayName");
        double amount = 0; string amountText = "";
        switch (type)
        {
            case "cheer":     amount = N("bits"); break;
            case "kicks":     amount = N("kicks.amount", "amount"); break;
            case "giftbomb":  amount = N("gifts", "count", "giftCount", "amount"); break;
            case "raid":      amount = N("viewers", "viewerCount"); break;
            case "superchat":
            case "supersticker":
                double micro = N("microAmount");
                amount = micro > 0 ? micro / 1000000.0 : ParseMoney(S("amount"));
                amountText = S("amount");
                break;
        }

        // Pruebas desde el panel de alertas.html: usa la cantidad que llega
        if (!string.IsNullOrEmpty(S("ciriType")) && N("amount") > 0) amount = N("amount");

        int months = (int)N("cumulative", "cumulativeMonths", "monthsSubscribed", "months", "memberMonth", "totalMonths");
        string tier = ParseTier(S("tier", "subTier"));
        string recipient = S("recipientUser", "recipientUserName", "recipient.0.userName", "recipientName", "recipient");
        string message = S("messageStripped", "message", "rawInput", "userInput", "text");

        var sb = new StringBuilder("{");
        P(sb, "overlay", "ciri-alertas"); P(sb, "type", type); P(sb, "platform", platform);
        P(sb, "user", user); P(sb, "message", message); P(sb, "recipient", recipient);
        P(sb, "tier", tier); P(sb, "amountText", amountText);
        P(sb, "rewardName", S("rewardName", "reward.title", "rewardTitle"));
        sb.Append("\"amount\":").Append(amount.ToString(CultureInfo.InvariantCulture)).Append(",");
        sb.Append("\"months\":").Append(months).Append("}");

        CPH.WebsocketBroadcastJson(sb.ToString());
        CPH.LogInfo("[Ciri] " + ev + " -> " + sb);

        // Luces Govee: la accion "Ciri - Luces" hace la animacion y vuelve al rojo
        if (CPH.ActionExists("Ciri - Luces"))
        {
            CPH.SetArgument("ciriLuz", type);
            CPH.SetArgument("ciriLuzReward", S("rewardName", "reward.title", "rewardTitle"));
            CPH.SetArgument("amount", amount);
            CPH.RunAction("Ciri - Luces", false);
        }
        return true;
    }

    // ---------- utilidades ----------
    string S(params string[] keys)
    {
        foreach (var k in keys)
            if (args.ContainsKey(k) && args[k] != null && args[k].ToString().Trim() != "") return args[k].ToString().Trim();
        return "";
    }
    double N(params string[] keys)
    {
        foreach (var k in keys)
        {
            if (!args.ContainsKey(k) || args[k] == null) continue;
            double v;
            if (double.TryParse(args[k].ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out v)) return v;
        }
        return 0;
    }
    bool B(params string[] keys)
    {
        foreach (var k in keys)
            if (args.ContainsKey(k) && args[k] != null && args[k].ToString().ToLowerInvariant() == "true") return true;
        return false;
    }
    double ParseMoney(string s)
    {
        var d = new StringBuilder(); bool dot = false;
        foreach (char c in (s ?? ""))
        {
            if (char.IsDigit(c)) d.Append(c);
            else if ((c == '.' || c == ',') && !dot && d.Length > 0) { d.Append('.'); dot = true; }
            else if (d.Length > 0) break;
        }
        double v = 0;
        double.TryParse(d.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out v);
        return v;
    }
    string ParseTier(string t)
    {
        t = (t ?? "").ToLowerInvariant();
        if (t.Contains("3")) return "3";
        if (t.Contains("2")) return "2";
        return t == "" ? "" : "1";
    }
    void P(StringBuilder sb, string k, string v)
    {
        sb.Append("\"").Append(k).Append("\":\"").Append(Esc(v)).Append("\",");
    }
    string Esc(string s)
    {
        if (s == null) return "";
        var o = new StringBuilder();
        foreach (char c in s)
        {
            switch (c)
            {
                case '"': o.Append("\\\""); break;
                case '\\': o.Append("\\\\"); break;
                case '\n': o.Append("\\n"); break;
                case '\r': break;
                case '\t': o.Append(" "); break;
                default: if (c < 32) break; o.Append(c); break;
            }
        }
        return o.ToString();
    }
}
