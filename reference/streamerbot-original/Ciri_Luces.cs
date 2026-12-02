// =====================================================================
//  Ciri - Luces  (luces Govee en las alertas)
//  Una sola copia del codigo para estas acciones (decide por el nombre):
//    "Ciri - Luces"    -> animacion segun la alerta y vuelta al color normal
//    "Luces - Buscar"  -> busca las luces en la red (se hace solo la 1a vez)
//    "Luces - Normal"  -> enciende y pone el color normal (rojo)
//    "Luces - Apagar"  -> apaga todas
//  H6076 y H615C: control LAN (UDP, sin internet, instantaneo).
//  H6008 (sin LAN): por la nube de Govee SOLO si existe la variable global
//    persistida "goveeApiKey" (la pega Choky en Streamer.bot, nadie mas).
//  IPs a mano (opcional): variable global persistida "goveeIPsManual" = "192.168.1.50,192.168.1.51"
// =====================================================================
using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;

public class CPHInline
{
    // ---- Color normal al que vuelven las luces ----
    const int DEF_R = 255, DEF_G = 0, DEF_B = 0;
    const int OFF = -1;   // paso "a oscuras" (brillo al minimo, la luz NO se apaga)

    UdpClient tx;

    public bool Execute()
    {
        string accion = S("actionName").ToLowerInvariant();
        try
        {
            tx = new UdpClient(); tx.EnableBroadcast = true;
            if (accion.Contains("buscar")) { Buscar(); return true; }

            // deja creada la variable para que Choky solo pegue la clave
            if (CPH.GetGlobalVar<string>("goveeApiKey", true) == null) CPH.SetGlobalVar("goveeApiKey", "", true);
            if (Key() != "" && !(CPH.GetGlobalVar<string>("goveeCloud", true) ?? "").Contains("|") && !CPH.GetGlobalVar<bool>("goveeNubeBuscada2", false))
            { CPH.SetGlobalVar("goveeNubeBuscada2", true, false); BuscarNube(new List<string>()); }

            List<string> ips = IpsLan();
            if (ips.Count == 0 && !CPH.GetGlobalVar<bool>("goveeBuscado", false)) { CPH.SetGlobalVar("goveeBuscado", true, false); Buscar(); ips = IpsLan(); }
            // Si no se encontraron por busqueda (firewall/VPN), se manda a toda la red local: las Govee con LAN Control lo aceptan
            if (ips.Count == 0) ips = Difusion();

            if (accion.Contains("apagar")) { CPH.SetGlobalVar("lucesApagadas", true, false); foreach (var ip in ips) Lan(ip, Turn(0)); CloudPower(false); return true; }
            if (accion.Contains("normal"))
            {
                CPH.SetGlobalVar("luzActual", "", false);   // vuelve al rojo de siempre
                CPH.SetGlobalVar("lucesApagadas", false, false);
                Final(ips); CloudColor(DEF_R, DEF_G, DEF_B, true); return true;
            }

            // Si Choky apago las luces con el Stream Deck, las alertas no las encienden
            if (CPH.GetGlobalVar<bool>("lucesApagadas", false)) return true;

            // Canjes "Luz Roja", "Luz Verde"... : cambian el color base hasta el siguiente canje o el boton LUZ ROJA
            string canje = Norm(S("ciriLuzReward", "rewardName", "reward.title", "rewardTitle"));
            if (canje.StartsWith("luz"))
            {
                if (canje.Contains("fiesta") || canje.Contains("arcoiris"))
                {
                    var f = new List<int[]>(); for (int v = 0; v < 5; v++) Arcoiris(f, 1);
                    Reproducir(ips, f); Final(ips); return true;
                }
                int[] c = ColorDeCanje(canje);
                if (c == null) { CPH.LogInfo("[Luces] Color no reconocido: " + canje); return true; }
                CPH.SetGlobalVar("luzActual", c[0] + "," + c[1] + "," + c[2], false);
                Color(ips, 255, 255, 255); Thread.Sleep(250);
                Final(ips); CloudColor(c[0], c[1], c[2], false);
                return true;
            }

            List<int[]> pasos = Animacion(S("ciriLuz", "ciriType"), Norm(S("ciriLuzReward", "rewardName", "reward.title", "rewardTitle")), N("amount", "bits"));
            if (pasos == null || pasos.Count == 0) return true;

            // H6008 por nube: solo el color fuerte de la animacion y la vuelta (la nube es lenta)
            int[] fuerte = null; int total = 0;
            foreach (var p in pasos) { total += p[3]; if (fuerte == null && p[0] != OFF) fuerte = p; }
            if (fuerte != null) CloudAnim(fuerte, total);

            Reproducir(ips, pasos);
            Final(ips);
        }
        catch (Exception ex) { CPH.LogWarn("[Luces] " + ex.Message); }
        finally { if (tx != null) tx.Close(); }
        return true;
    }

    // Color base: el del ultimo canje "Luz ..." o el rojo de siempre
    int[] Base()
    {
        string v = CPH.GetGlobalVar<string>("luzActual", false) ?? "";
        var p = v.Split(',');
        int r, g, b;
        if (p.Length == 3 && int.TryParse(p[0], out r) && int.TryParse(p[1], out g) && int.TryParse(p[2], out b)) return new[] { r, g, b };
        return new[] { DEF_R, DEF_G, DEF_B };
    }
    // "A oscuras" = brillo al minimo (nunca color negro ni apagar: algunas tiras se quedan apagadas)
    void Reproducir(List<string> ips, List<int[]> pasos)
    {
        bool oscuro = false;
        foreach (var p in pasos)
        {
            if (p[0] == OFF) { if (!oscuro) { Brillo(ips, 1); oscuro = true; } }
            else
            {
                if (oscuro) { Brillo(ips, BrilloNormal()); oscuro = false; Thread.Sleep(40); }
                Color(ips, p[0], p[1], p[2]);
            }
            Thread.Sleep(Math.Max(80, p[3]));
        }
    }
    int BrilloNormal() { int b = CPH.GetGlobalVar<int>("goveeBrillo", true); return (b < 1 || b > 100) ? 100 : b; }
    void Brillo(List<string> ips, int v)
    {
        string j = "{\"msg\":{\"cmd\":\"brightness\",\"data\":{\"value\":" + v + "}}}";
        foreach (var ip in ips) Lan(ip, j);
    }
    // Vuelta al color base: encender + color, repetido por si se pierde algun paquete
    void Final(List<string> ips)
    {
        int[] c = Base();
        for (int i = 0; i < 3; i++)
        {
            foreach (var ip in ips) Lan(ip, Turn(1));
            Thread.Sleep(150);
            Brillo(ips, BrilloNormal());
            Thread.Sleep(100);
            Color(ips, c[0], c[1], c[2]);
            Thread.Sleep(250);
        }
    }
    int[] ColorDeCanje(string n)
    {
        if (n.Contains("roj")) return new[] { 255, 0, 0 };
        if (n.Contains("verde")) return new[] { 0, 255, 40 };
        if (n.Contains("azul")) return new[] { 0, 60, 255 };
        if (n.Contains("amarill")) return new[] { 255, 200, 0 };
        if (n.Contains("morad") || n.Contains("purpura")) return new[] { 140, 0, 255 };
        if (n.Contains("rosa")) return new[] { 255, 20, 140 };
        if (n.Contains("cian") || n.Contains("celeste")) return new[] { 0, 230, 255 };
        if (n.Contains("naranja")) return new[] { 255, 80, 0 };
        if (n.Contains("blanc")) return new[] { 255, 255, 255 };
        return null;
    }

    // ================== ANIMACIONES (r, g, b, milisegundos) ==================
    List<int[]> Animacion(string tipo, string reward, double cantidad)
    {
        tipo = (tipo ?? "").ToLowerInvariant();
        var a = new List<int[]>();
        int[] MORADO = { 145, 70, 255 }, DORADO = { 255, 170, 0 }, BLANCO = { 255, 255, 255 }, VERDE = { 0, 255, 60 },
              AZUL = { 0, 120, 255 }, CIAN = { 0, 220, 255 }, NARANJA = { 255, 90, 0 }, AMARILLO = { 255, 220, 0 }, ROSA = { 255, 40, 160 };

        if (tipo == "saludo" || tipo == "voz" || tipo == "contador") return a;   // demasiado frecuentes o ya tienen su efecto

        // Canjes y efectos: se reconoce por el nombre del canje o por el tipo de efecto del overlay (panel de pruebas)
        string[] plataforma = { "follow", "sub", "giftsub", "giftbomb", "raid", "cheer", "kicks", "superchat", "supersticker" };
        if (reward != "" || Array.IndexOf(plataforma, tipo) < 0)
        {
            string k = reward + " " + tipo;
            if (k.Contains("voz")) return a;
            if (k.Contains("roja") || k.Contains("redcard")) { for (int i = 0; i < 4; i++) { a.Add(P(OFF, 220)); a.Add(P(new[] { 255, 0, 0 }, 220)); } return a; }
            if (k.Contains("maravillosa") || k.Contains("chess")) { for (int i = 0; i < 3; i++) { a.Add(P(DORADO, 350)); a.Add(P(VERDE, 350)); } return a; }
            if (k.Contains("flashbang") || k.Contains("cegadora")) { a.Add(P(BLANCO, 1800)); a.Add(P(new[] { 255, 200, 200 }, 600)); return a; }
            if (k.Contains("granada")) { a.Add(P(OFF, 500)); for (int i = 0; i < 5; i++) { a.Add(P(NARANJA, 120)); a.Add(P(AMARILLO, 120)); } return a; }
            if (k.Contains("disparo") || k.Contains("balazo")) { for (int i = 0; i < 8; i++) { a.Add(P(BLANCO, 90)); a.Add(P(OFF, 110)); } return a; }
            if (k.Contains("apagon")) { a.Add(P(OFF, 3500)); return a; }
            if (k.Contains("observa") || k.Contains("ojos")) { a.Add(P(new[] { 40, 0, 80 }, 1500)); a.Add(P(OFF, 400)); a.Add(P(new[] { 40, 0, 80 }, 1200)); return a; }
            if (k.Contains("screamer") || k.Contains("susto")) { a.Add(P(OFF, 1300)); a.Add(P(BLANCO, 250)); a.Add(P(new[] { 255, 0, 0 }, 250)); a.Add(P(BLANCO, 250)); return a; }
            if (k.Contains("glitch") || k.Contains("vhs")) { var r = new Random(); for (int i = 0; i < 12; i++) a.Add(P(new[] { r.Next(256), r.Next(256), r.Next(256) }, 140)); return a; }
            if (k.Contains("ladra")) { a.Add(P(AMARILLO, 250)); a.Add(P(OFF, 150)); a.Add(P(AMARILLO, 250)); a.Add(P(OFF, 150)); a.Add(P(AMARILLO, 400)); return a; }
            if (k.Contains("ciri")) { for (int i = 0; i < 3; i++) { a.Add(P(AMARILLO, 400)); a.Add(P(NARANJA, 400)); } return a; }
            if (k.Contains("rizz")) { a.Add(P(ROSA, 700)); a.Add(P(new[] { 255, 0, 80 }, 500)); a.Add(P(ROSA, 700)); return a; }
            if (k.Contains("hidrat") || k.Contains("agua")) { a.Add(P(CIAN, 900)); a.Add(P(AZUL, 900)); a.Add(P(CIAN, 900)); return a; }
            if (k.Contains("postura") || k.Contains("espalda")) { a.Add(P(VERDE, 900)); a.Add(P(OFF, 300)); a.Add(P(VERDE, 900)); return a; }
            if (k.Contains("mensaje") || k.Contains("destaca") || k.Contains("qr") || k.Contains("suscribete") || k.Contains("clip"))
            { a.Add(P(CIAN, 1000)); a.Add(P(BLANCO, 300)); a.Add(P(CIAN, 700)); return a; }
            // memes (Bruh, GG, Skill Issue, Noob, F, Emotional Damage...) y cualquier otro canje
            a.Add(P(AZUL, 500)); a.Add(P(MORADO, 500)); a.Add(P(AZUL, 500)); return a;
        }

        switch (tipo)
        {
            case "follow":
                a.Add(P(MORADO, 600)); a.Add(P(OFF, 200)); a.Add(P(MORADO, 900)); break;
            case "sub": case "giftsub":
                for (int i = 0; i < 4; i++) { a.Add(P(MORADO, 400)); a.Add(P(DORADO, 400)); } break;
            case "giftbomb": case "raid":
                Arcoiris(a, tipo == "raid" ? 3 : 2); break;
            case "cheer":
                if (cantidad >= 1000) Arcoiris(a, 2);
                else { int[] c = cantidad >= 100 ? AZUL : VERDE; for (int i = 0; i < 3; i++) { a.Add(P(c, 450)); a.Add(P(BLANCO, 150)); } }
                break;
            case "kicks":
                for (int i = 0; i < 3; i++) { a.Add(P(VERDE, 450)); a.Add(P(new[] { 83, 252, 24 }, 300)); } break;
            case "superchat": case "supersticker":
                for (int i = 0; i < 3; i++) { a.Add(P(DORADO, 500)); a.Add(P(VERDE, 400)); } break;
            default:
                a.Add(P(MORADO, 800)); a.Add(P(OFF, 200)); a.Add(P(MORADO, 800)); break;
        }
        return a;
    }
    void Arcoiris(List<int[]> a, int vueltas)
    {
        int[][] c = { new[] { 255, 0, 0 }, new[] { 255, 120, 0 }, new[] { 255, 230, 0 }, new[] { 0, 255, 0 }, new[] { 0, 160, 255 }, new[] { 120, 0, 255 }, new[] { 255, 0, 200 } };
        for (int v = 0; v < vueltas; v++) foreach (var x in c) a.Add(P(x, 200));
    }
    int[] P(int[] c, int ms) { return new[] { c[0], c[1], c[2], ms }; }
    int[] P(int off, int ms) { return new[] { OFF, 0, 0, ms }; }

    // ================== LAN (H6076, H615C) ==================
    string Turn(int v) { return "{\"msg\":{\"cmd\":\"turn\",\"data\":{\"value\":" + v + "}}}"; }
    void Color(List<string> ips, int r, int g, int b)
    {
        string j = "{\"msg\":{\"cmd\":\"colorwc\",\"data\":{\"color\":{\"r\":" + r + ",\"g\":" + g + ",\"b\":" + b + "},\"colorTemInKelvin\":0}}}";
        foreach (var ip in ips) Lan(ip, j);
    }
    void Lan(string ip, string json)
    {
        try { byte[] d = Encoding.UTF8.GetBytes(json); tx.Send(d, d.Length, ip, 4003); }
        catch (Exception ex) { CPH.LogWarn("[Luces] " + ip + ": " + ex.Message); }
    }
    List<string> IpsLan()
    {
        var l = new List<string>();
        foreach (var x in (CPH.GetGlobalVar<string>("goveeLan", true) ?? "").Split(';'))
        { var ip = x.Split('|')[0].Trim(); if (ip != "" && !l.Contains(ip)) l.Add(ip); }
        foreach (var x in (CPH.GetGlobalVar<string>("goveeIPsManual", true) ?? "").Split(',', ';', ' '))
        { var ip = x.Trim(); if (ip != "" && !l.Contains(ip)) l.Add(ip); }
        return l;
    }

    List<string> Difusion()
    {
        var l = new List<string>();
        foreach (var addr in Dns.GetHostAddresses(Dns.GetHostName()))
        {
            if (addr.AddressFamily != AddressFamily.InterNetwork) continue;
            byte[] b = addr.GetAddressBytes();
            if (b[0] == 127 || (b[0] == 169 && b[1] == 254)) continue;
            string bc = b[0] + "." + b[1] + "." + b[2] + ".255";
            if (!l.Contains(bc)) l.Add(bc);
        }
        l.Add("255.255.255.255");
        return l;
    }

    void Buscar()
    {
        var encontradas = new List<string>(); var skusLan = new List<string>();
        UdpClient rx = null;
        try
        {
            rx = new UdpClient();
            rx.Client.SetSocketOption(SocketOptionLevel.Socket, SocketOptionName.ReuseAddress, true);
            rx.Client.Bind(new IPEndPoint(IPAddress.Any, 4002));
            rx.Client.ReceiveTimeout = 400;
            byte[] scan = Encoding.UTF8.GetBytes("{\"msg\":{\"cmd\":\"scan\",\"data\":{\"account_topic\":\"reserve\"}}}");
            var grupo = new IPEndPoint(IPAddress.Parse("239.255.255.250"), 4001);
            // enviar el scan por cada tarjeta de red (por si hay adaptadores virtuales)
            foreach (var addr in Dns.GetHostAddresses(Dns.GetHostName()))
            {
                if (addr.AddressFamily != AddressFamily.InterNetwork) continue;
                try { using (var s = new UdpClient(new IPEndPoint(addr, 0))) { s.Send(scan, scan.Length, grupo); } } catch { }
            }
            try { rx.Send(scan, scan.Length, grupo); } catch { }

            DateTime fin = DateTime.Now.AddSeconds(3);
            while (DateTime.Now < fin)
            {
                try
                {
                    var from = new IPEndPoint(IPAddress.Any, 0);
                    string r = Encoding.UTF8.GetString(rx.Receive(ref from));
                    string ip = Campo(r, "ip"); if (ip == "") ip = from.Address.ToString();
                    string sku = Campo(r, "sku");
                    string e = ip + "|" + sku;
                    if (!encontradas.Contains(e)) { encontradas.Add(e); skusLan.Add(sku); CPH.LogInfo("[Luces] LAN: " + sku + " en " + ip); }
                }
                catch (SocketException) { }
            }
        }
        catch (Exception ex) { CPH.LogWarn("[Luces] Busqueda LAN: " + ex.Message); }
        finally { if (rx != null) rx.Close(); }
        if (encontradas.Count > 0) CPH.SetGlobalVar("goveeLan", string.Join(";", encontradas), true);
        else CPH.LogWarn("[Luces] No respondio ninguna luz por LAN (LAN Control activado? misma red? firewall?)");

        BuscarNube(skusLan);
    }

    void BuscarNube(List<string> skusLan)
    {
        // Nube (H6008 y cualquier luz sin LAN)
        string key = Key();
        if (key == "") { CPH.LogInfo("[Luces] Sin goveeApiKey: el H6008 no se usa"); return; }
        try
        {
            string r;
            using (var wc = Web(key)) r = wc.DownloadString("https://openapi.api.govee.com/router/api/v1/user/devices");
            var nube = new List<string>(); int i = 0;
            while ((i = r.IndexOf("\"sku\":\"", i)) >= 0)
            {
                string sku = Campo(r.Substring(i), "sku");
                int j = r.IndexOf("\"device\":\"", i);
                string dev = j >= 0 ? Campo(r.Substring(j), "device") : "";
                i += 6;
                int sig = r.IndexOf("\"sku\":\"", i + 6); string trozo = sig > 0 ? r.Substring(i, sig - i) : r.Substring(i);
                if (sku == "" || dev == "" || skusLan.Contains(sku)) continue;
                if (!EsLuzNube(sku) || !trozo.Contains("devices.types.light")) continue;   // fuera grupos, termometros, humidificadores...
                if (sku.ToUpperInvariant().StartsWith("H6076") || sku.ToUpperInvariant().StartsWith("H615C")) continue;
                string nombre = Campo(trozo, "deviceName").Replace("|", " ").Replace(";", " ");
                nube.Add(sku + "|" + dev + "|" + nombre); CPH.LogInfo("[Luces] Nube: " + sku + " '" + nombre + "'");
            }
            CPH.SetGlobalVar("goveeCloud", string.Join(";", nube), true);
        }
        catch (Exception ex) { CPH.LogWarn("[Luces] Nube Govee: " + ex.Message); }
    }

    // ================== NUBE (H6008) ==================
    string Key() { return (CPH.GetGlobalVar<string>("goveeApiKey", true) ?? "").Trim(); }
    List<string[]> Cloud()
    {
        var l = new List<string[]>();
        if (Key() == "") return l;
        // Solo los bombillos cuyo nombre (en la app Govee) contenga lo que diga "goveeNubeLuces" (por defecto "sala")
        string filtro = (CPH.GetGlobalVar<string>("goveeNubeLuces", true) ?? "").Trim();
        if (filtro == "") filtro = "sala";
        var nombres = new List<string>();
        foreach (var f in filtro.Split(',')) if (f.Trim() != "") nombres.Add(Norm(f.Trim()));
        foreach (var x in (CPH.GetGlobalVar<string>("goveeCloud", true) ?? "").Split(';'))
        {
            var p = x.Split('|');
            if (p.Length < 3 || p[1] == "" || !EsLuzNube(p[0])) continue;
            string n = Norm(p[2]);
            foreach (var f in nombres) if (n.Contains(f)) { l.Add(p); break; }
        }
        return l;
    }
    bool EsLuzNube(string sku)
    {
        sku = (sku ?? "").ToUpperInvariant();
        return sku.StartsWith("H6") && !sku.StartsWith("H6076") && !sku.StartsWith("H615C");
    }
    WebClient Web(string key)
    {
        ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        var wc = new WebClient(); wc.Encoding = Encoding.UTF8;
        wc.Headers.Add("Govee-API-Key", key); wc.Headers.Add("Content-Type", "application/json");
        return wc;
    }
    void CloudSend(string instance, string type, int value)
    {
        string key = Key();
        foreach (var d in Cloud())
        {
            try
            {
                string body = "{\"requestId\":\"" + Guid.NewGuid() + "\",\"payload\":{\"sku\":\"" + d[0] + "\",\"device\":\"" + d[1] +
                              "\",\"capability\":{\"type\":\"" + type + "\",\"instance\":\"" + instance + "\",\"value\":" + value + "}}}";
                using (var wc = Web(key)) wc.UploadString("https://openapi.api.govee.com/router/api/v1/device/control", "POST", body);
            }
            catch (Exception ex) { CPH.LogWarn("[Luces] Nube " + d[0] + ": " + ex.Message); }
        }
    }
    void CloudColor(int r, int g, int b, bool esperar)
    {
        if (Cloud().Count == 0) return;
        int v = (r << 16) | (g << 8) | b;
        if (esperar) { CloudSend("powerSwitch", "devices.capabilities.on_off", 1); CloudSend("colorRgb", "devices.capabilities.color_setting", v); }
        else ThreadPool.QueueUserWorkItem(_ => { CloudSend("powerSwitch", "devices.capabilities.on_off", 1); CloudSend("colorRgb", "devices.capabilities.color_setting", v); });
    }
    void CloudPower(bool on)
    {
        if (Cloud().Count == 0) return;
        CloudSend("powerSwitch", "devices.capabilities.on_off", on ? 1 : 0);
    }
    void CloudAnim(int[] c, int duracion)
    {
        if (Cloud().Count == 0) return;
        // limite de la API: como mucho una animacion por nube cada 8 s
        long ahora = DateTime.UtcNow.Ticks;
        long ultima = CPH.GetGlobalVar<long>("goveeCloudUltima", false);
        if (ahora - ultima < TimeSpan.FromSeconds(8).Ticks) return;
        CPH.SetGlobalVar("goveeCloudUltima", ahora, false);
        int v = (c[0] << 16) | (c[1] << 8) | c[2];
        int[] bs = Base(); int vuelta = (bs[0] << 16) | (bs[1] << 8) | bs[2];
        ThreadPool.QueueUserWorkItem(_ =>
        {
            CloudSend("colorRgb", "devices.capabilities.color_setting", v);
            Thread.Sleep(Math.Max(1500, duracion));
            CloudSend("powerSwitch", "devices.capabilities.on_off", 1);
            CloudSend("colorRgb", "devices.capabilities.color_setting", vuelta);
        });
    }

    // ================== utilidades ==================
    string Campo(string json, string k)
    {
        string m = "\"" + k + "\":\""; int i = json.IndexOf(m); if (i < 0) return "";
        i += m.Length; int j = json.IndexOf('"', i); return j < 0 ? "" : json.Substring(i, j - i);
    }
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
            double v; if (double.TryParse(args[k].ToString(), System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out v)) return v;
        }
        return 0;
    }
    string Norm(string s)
    {
        s = (s ?? "").ToLowerInvariant();
        var o = new StringBuilder();
        foreach (char c in s.Normalize(NormalizationForm.FormD))
            if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark) o.Append(c);
        return o.ToString();
    }
}
