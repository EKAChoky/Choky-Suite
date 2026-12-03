using System;
using Newtonsoft.Json;

// Choky Studio v4.8 · !subathon → Temporizador subathon (pestaña Stream). Solo tú (broadcaster) y tus moderadores.
// Cómo ponerla: Streamer.bot → Commands → nuevo comando «!subathon» (Location: Start) → acción con «Execute C# Code» y este código.
// Uso en el chat: «!subathon +10» (suma 10 min) · «!subathon -5» (resta 5) · «!subathon pausa» · «!subathon sigue» · «!subathon reinicia 120».
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        string a = Arg("input0").ToLower(), b = Arg("input1");
        if (a == "") a = Arg("op").ToLower();
        string op = ""; double min = 0;
        if (a == "pausa" || a == "pause" || a == "stop") op = "pausa";
        else if (a == "sigue" || a == "seguir" || a == "resume" || a == "play") op = "sigue";
        else if (a == "reinicia" || a == "reiniciar" || a == "reset") { op = "reinicia"; double.TryParse(b, out min); }
        else if (a.StartsWith("+") || a.StartsWith("-") || char.IsDigit(a.Length > 0 ? a[0] : 'x'))
        { if (double.TryParse(a.Replace("+", ""), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out min)) op = "suma"; }
        if (op == "") { CPH.LogInfo("Choky Studio: !subathon necesita +minutos, -minutos, pausa, sigue o reinicia."); return false; }
        var data = new { choky = "subathon", op = op, min = min, user = Arg("userName") };
        CPH.WebsocketBroadcastJson(JsonConvert.SerializeObject(data));
        return true;
    }
    // Solo tú (broadcaster) y tus moderadores cuando se usa como comando del chat.
    // Si no viene de un comando (Stream Deck, atajo de teclado, otra acción o integración), se permite.
    private bool Permitido()
    {
        if (Arg("command") == "" && Arg("commandId") == "") return true;
        string user = Arg("userName"), uid = Arg("userId");
        if (user == "" && uid == "") return true;
        foreach (string k in new[] { "isBroadcaster", "isOwner", "isModerator", "isMod" })
            if (Arg(k).ToLower() == "true") return true;
        string tipo = Arg("userType").ToLower();
        if (tipo == "broadcaster" || tipo == "owner" || tipo == "moderator" || tipo == "mod") return true;
        if (uid != "" && (uid == Arg("broadcastUserId") || uid == Arg("broadcasterUserId"))) return true;
        foreach (string k in new[] { "broadcastUserName", "broadcastUser", "broadcasterUserName" })
            if (Arg(k) != "" && user.ToLower() == Arg(k).ToLower()) return true;
        CPH.LogInfo("Choky Studio: " + user + " no tiene permiso para este comando (solo broadcaster y moderadores).");
        return false;
    }
    private string Arg(string k) { return (args.ContainsKey(k) && args[k] != null) ? args[k].ToString() : ""; }
}
