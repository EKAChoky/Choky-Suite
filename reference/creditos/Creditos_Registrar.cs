using System;
using System.IO;
using System.Text;
using System.Collections.Generic;

// Créditos del directo — REGISTRAR
// Va en la acción "Créditos - Registrar". Guarda cada evento (chat, follows, subs, raids, apoyos, canjes)
// de Twitch, YouTube y Kick en sesion.txt y regenera creditos-data.js para el overlay.
public class CPHInline
{
    const string Carpeta = @"D:\ChokyStream\creditos";
    // Cuentas que NO salen en los créditos (tú y los bots). En minúsculas.
    static readonly string[] Excluir = { "ichokytv", "choky", "chokyplay", "streamelements", "streamlabs", "nightbot", "moobot", "sery_bot", "botrixoficial", "kickbot", "soundalerts" };
    static readonly object Candado = new object();

    public bool Execute()
    {
        string ev = Arg("__source");
        if (string.IsNullOrEmpty(ev)) { try { ev = CPH.GetEventType().ToString(); } catch { ev = ""; } }
        if (string.IsNullOrEmpty(ev)) return true;

        string plat = ev.StartsWith("Twitch") ? "tw" : ev.StartsWith("YouTube") ? "yt" : ev.StartsWith("Kick") ? "kk" : "";
        string user = Arg("user", "userName", "username", "displayName");
        if (string.IsNullOrWhiteSpace(user) || plat == "") return true;
        if (Array.IndexOf(Excluir, user.Trim().ToLowerInvariant()) >= 0) return true;

        string cat = "", extra = "";
        if (ev.Contains("Raid") || ev.Contains("Host")) { cat = "raids"; extra = Arg("viewers"); }
        else if (ev.Contains("Cheer") || ev.Contains("SuperChat") || ev.Contains("SuperSticker") || ev.Contains("Kicks") || ev.Contains("Tip") || ev.Contains("Donation"))
        {
            cat = "apoyos";
            string bits = Arg("bits");
            extra = bits != "" ? bits + " bits" : ev.Contains("Kicks") ? Arg("amount", "kicks", "quantity") + " Kicks" : (ev.Contains("SuperSticker") ? "Super Sticker " : "Super Chat ") + Arg("amount", "microAmount");
        }
        else if (ev.Contains("Gift"))
        {
            if (ev.Contains("Received") || Arg("fromSubBomb").ToLowerInvariant() == "true" || Arg("fromGiftBomb").ToLowerInvariant() == "true") return true;
            cat = "regalos"; extra = Arg("gifts", "count", "quantity"); if (extra == "") extra = "1";
        }
        else if (ev.Contains("NewSubscriber") || ev.Contains("Follow")) cat = "seguidores";
        else if (ev.Contains("Sub") || ev.Contains("Sponsor") || ev.Contains("Member"))
        {
            cat = "subs";
            string meses = Arg("cumulative", "monthsSubscribed", "months");
            extra = plat == "yt" ? "miembro" : (meses != "" && meses != "0" && meses != "1" ? meses + " meses" : "");
        }
        else if (ev.Contains("Reward") || ev.Contains("Redemption")) { cat = "canjes"; extra = Arg("rewardName", "rewardTitle", "reward"); }
        else if (ev.EndsWith("Message") && !ev.Contains("Deleted")) cat = "chat";
        if (cat == "") return true;

        lock (Candado)
        {
            Directory.CreateDirectory(Carpeta);
            string log = Path.Combine(Carpeta, "sesion.txt");
            File.AppendAllText(log, string.Join("\t", cat, plat, Limpia(user), Limpia(extra)) + "\n", Encoding.UTF8);
            Generar(log);
        }
        return true;
    }

    string Arg(params string[] names)
    {
        foreach (var n in names)
            if (args.ContainsKey(n) && args[n] != null && args[n].ToString().Trim() != "") return args[n].ToString().Trim();
        return "";
    }
    static string Limpia(string s) { return (s ?? "").Replace("\t", " ").Replace("\r", " ").Replace("\n", " ").Trim(); }

    class Entrada { public string n, p; public long num; public int c; public List<string> extras = new List<string>(); }

    void Generar(string log)
    {
        var cats = new[] { "raids", "subs", "regalos", "apoyos", "seguidores", "canjes", "chat" };
        var datos = new Dictionary<string, List<Entrada>>();
        foreach (var c in cats) datos[c] = new List<Entrada>();
        foreach (var linea in File.ReadAllLines(log, Encoding.UTF8))
        {
            var f = linea.Split('\t'); if (f.Length < 4 || !datos.ContainsKey(f[0])) continue;
            var lista = datos[f[0]];
            Entrada e = null;
            foreach (var x in lista) if (x.p == f[1] && string.Equals(x.n, f[2], StringComparison.OrdinalIgnoreCase)) { e = x; break; }
            if (e == null) { e = new Entrada { n = f[2], p = f[1] }; lista.Add(e); }
            e.c++;
            long v; string num = f[3].Split(' ')[0];
            if ((f[0] == "regalos" || f[0] == "raids" || (f[0] == "apoyos" && (f[3].EndsWith(" bits") || f[3].EndsWith(" Kicks")))) && long.TryParse(num, out v)) e.num += v;
            else if (f[3] != "" && !e.extras.Contains(f[3])) e.extras.Add(f[3]);
            if (f[0] == "apoyos" && f[3].EndsWith(" bits")) e.extras.RemoveAll(x => x.EndsWith(" bits"));
        }

        var sb = new StringBuilder();
        sb.Append("window.CREDITOS={fecha:").Append(Js(DateTime.Now.ToString("d 'de' MMMM 'de' yyyy", new System.Globalization.CultureInfo("es-ES"))));
        foreach (var c in cats)
        {
            sb.Append(",").Append(c).Append(":[");
            var items = new List<string>();
            foreach (var e in datos[c]) items.Add("{n:" + Js(e.n) + ",p:" + Js(e.p) + (c == "chat" ? ",c:" + e.c : ",x:" + Js(Extra(c, e))) + "}");
            sb.Append(string.Join(",", items.ToArray()));
            sb.Append("]");
        }
        sb.Append("};");
        File.WriteAllText(Path.Combine(Carpeta, "creditos-data.js"), sb.ToString(), new UTF8Encoding(false));
    }

    static string Extra(string c, Entrada e)
    {
        if (c == "raids") return e.num > 0 ? e.num + " espectadores" : "";
        if (c == "regalos") return e.num == 1 ? "1 sub regalada" : e.num + " subs regaladas";
        if (c == "apoyos")
        {
            var partes = new List<string>(e.extras);
            if (e.num > 0) partes.Insert(0, e.p == "kk" ? e.num + " Kicks" : e.num + " bits");
            return string.Join(", ", Primeros(partes, 3));
        }
        if (c == "canjes") return string.Join(", ", Primeros(e.extras, 3));
        return e.extras.Count > 0 ? e.extras[e.extras.Count - 1] : "";
    }

    static string[] Primeros(List<string> l, int n)
    {
        return l.GetRange(0, Math.Min(n, l.Count)).ToArray();
    }

    static string Js(string s)
    {
        var sb = new StringBuilder("\"");
        foreach (char ch in s ?? "")
        {
            if (ch == '"' || ch == '\\') sb.Append('\\').Append(ch);
            else if (ch == '<') sb.Append("\\u003c");
            else if (ch < 32) sb.Append(' ');
            else sb.Append(ch);
        }
        return sb.Append('"').ToString();
    }
}
