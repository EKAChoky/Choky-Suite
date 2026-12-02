// =====================================================================
//  Ciri - Saludos  (primer "hola" de cada persona en el directo)
//  Triggers: Twitch > Chat > Chat Message · YouTube > Chat > Message · Kick > Chat > Chat Message
//  Cada persona sale UNA sola vez por directo (se reinicia a las 6:00 de la manana).
// =====================================================================
using System;
using System.Text;
using System.Globalization;

public class CPHInline
{
    // Palabras que cuentan como saludo (sin tildes, en minusculas)
    static readonly string[] SALUDOS = {
        "hola","holaa","holaaa","holi","holis","ola","olaa","buenas","wenas","weenas","buenos dias","buenas tardes","buenas noches",
        "saludos","saludo","que tal","q tal","que onda","q onda","klk","que lo que","como estas","como estan","como andas","como va",
        "hey","hello","hi","hii","hallo","bienvenido","llegue","presente","ey","epa","eyy","buenass","good morning","good evening"
    };
    // Bots que nunca saludan
    static readonly string[] BOTS = { "streamelements","nightbot","streamlabs","moobot","fossabot","botrix","botrixoficial","kickbot","sery_bot","wizebot","soundalerts" };

    public bool Execute()
    {
        string ev = CPH.GetEventType().ToString().ToLowerInvariant();
        string platform = ev.StartsWith("youtube") ? "youtube" : ev.StartsWith("kick") ? "kick" : "twitch";
        string user = S("user", "userName", "displayName", "username");
        string msg = S("messageStripped", "message", "rawInput");
        if (user == "" || msg == "") return true;

        string u = user.ToLowerInvariant();
        foreach (var b in BOTS) if (u == b) return true;
        string me = S("broadcastUserName", "broadcastUser", "broadcasterName").ToLowerInvariant();
        if (me != "" && u == me) return true;
        if (msg.StartsWith("!")) return true;

        // Lista de quien ya saludo en este directo
        string day = DateTime.Now.AddHours(-6).ToString("yyyy-MM-dd");
        if (CPH.GetGlobalVar<string>("ciriSaludosDia", false) != day)
        {
            CPH.SetGlobalVar("ciriSaludosDia", day, false);
            CPH.SetGlobalVar("ciriSaludos", "|", false);
        }
        string seen = CPH.GetGlobalVar<string>("ciriSaludos", false) ?? "|";
        string key = "|" + platform + ":" + u + "|";
        if (seen.Contains(key)) return true;

        if (!IsGreeting(msg)) return true;
        CPH.SetGlobalVar("ciriSaludos", seen + platform + ":" + u + "|", false);

        string shown = msg.Length > 60 ? msg.Substring(0, 60) + "..." : msg;
        var sb = new StringBuilder("{");
        P(sb, "overlay", "ciri-alertas"); P(sb, "type", "saludo"); P(sb, "platform", platform);
        P(sb, "user", user); P(sb, "message", shown);
        sb.Append("\"amount\":0}");
        CPH.WebsocketBroadcastJson(sb.ToString());
        CPH.LogInfo("[Ciri] Saludo de " + user + " (" + platform + ")");
        return true;
    }

    bool IsGreeting(string msg)
    {
        // Normaliza: minusculas, sin tildes, solo letras y espacios, letras repetidas "holaaaa" -> "holaa"
        string n = msg.ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var o = new StringBuilder(" ");
        char last = ' '; int rep = 0;
        foreach (char c in n)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
            char ch = char.IsLetter(c) ? c : ' ';
            if (ch == last) { rep++; if (rep >= 2) continue; } else rep = 0;
            if (ch == ' ' && last == ' ') continue;
            o.Append(ch); last = ch;
        }
        string t = o.ToString().TrimEnd() + " ";
        foreach (var s in SALUDOS) if (t.Contains(" " + s + " ")) return true;
        return false;
    }

    string S(params string[] keys)
    {
        foreach (var k in keys)
            if (args.ContainsKey(k) && args[k] != null && args[k].ToString().Trim() != "") return args[k].ToString().Trim();
        return "";
    }
    void P(StringBuilder sb, string k, string v)
    {
        var o = new StringBuilder();
        foreach (char c in (v ?? "")) { if (c == '"') o.Append("\\\""); else if (c == '\\') o.Append("\\\\"); else if (c >= 32) o.Append(c); }
        sb.Append("\"").Append(k).Append("\":\"").Append(o).Append("\",");
    }
}
