using System;
using Newtonsoft.Json;

// Choky Studio v4.8 · !lluvia [emote] → Lluvia de emotes (pestaña Stream). Solo tú (broadcaster) y tus moderadores.
// Cómo ponerla: Streamer.bot → Commands → nuevo comando «!lluvia» (Location: Start) → acción con «Execute C# Code» y este código.
// Ejemplos: «!lluvia» (estrellas del tema) · «!lluvia 🎉» · «!lluvia Kappa» (si ese emote ya salió en el chat, cae su imagen).
// También sirve desde Stream Deck u otra acción: pon antes los argumentos «emote» y «count».
public class CPHInline
{
    public bool Execute()
    {
        if (!Permitido()) return false;
        string emote = Arg("emote");
        if (emote == "") emote = Arg("input0");
        if (emote == "") emote = Arg("rawInput").Trim().Split(' ')[0];
        int count = 40; int n;
        if (int.TryParse(Arg("count"), out n) && n > 0) count = Math.Min(200, n);
        else if (int.TryParse(Arg("input1"), out n) && n > 0) count = Math.Min(200, n);
        var data = new { choky = "lluvia", emote = emote, count = count, user = Arg("userName") };
        CPH.WebsocketBroadcastJson(JsonConvert.SerializeObject(data));
        CPH.LogInfo("Choky Studio: lluvia de " + (emote == "" ? "estrellas" : emote) + " x" + count);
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
