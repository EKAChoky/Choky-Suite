// =====================================================================
//  Voz - Ciclo  (cambio de voz de Voicemod durante X segundos)
//  Lo llaman las acciones "Voz - <nombre>" despues de elegir la voz.
//  Quita el micro normal de la pista 1 (stream) y abre "Voz Voicemod"; la pista 2 (MICRO) sigue grabando tu voz limpia.
// =====================================================================
using System;

public class CPHInline
{
    const string MIC  = "Captura de entrada audio";   // micro normal (Focusrite)
    const string VOZ  = "Voz Voicemod";               // Microfono (Voicemod)
    const int    SEGS = 30;

    public bool Execute()
    {
        int segs = SEGS;
        if (args.ContainsKey("vozSegundos")) int.TryParse(args["vozSegundos"].ToString(), out segs);
        if (segs < 5) segs = SEGS;

        // Aviso en el overlay (cuenta atras sincronizada con la voz)
        string reward = A("rewardName"), user = A("user");
        string nombre = reward;
        int i = reward.IndexOf(':');
        if (i >= 0) nombre = reward.Substring(i + 1).Trim();
        else if (reward.ToLowerInvariant().StartsWith("voz de ")) nombre = reward.Substring(7).Trim();
        CPH.WebsocketBroadcastJson("{\"overlay\":\"ciri-alertas\",\"type\":\"voz\",\"platform\":\"" + E(A("ciriPlatform")) +
            "\",\"user\":\"" + E(user) + "\",\"voiceName\":\"" + E(nombre) + "\",\"amount\":" + segs + "}");

        CPH.VoiceModVoiceChangerOn();
        Mute(VOZ, false);
        Pista1(MIC, false);
        CPH.LogInfo("[Ciri] Voz activada " + segs + " s");

        CPH.Wait(segs * 1000);

        Pista1(MIC, true);
        Mute(VOZ, true);
        CPH.LogInfo("[Ciri] Voz terminada");
        return true;
    }

    string A(string k) { return args.ContainsKey(k) && args[k] != null ? args[k].ToString() : ""; }
    string E(string s) { var o = new System.Text.StringBuilder(); foreach (char c in s ?? "") { if (c == '"' || c == '\\') o.Append('\\'); if (c >= 32) o.Append(c); } return o.ToString(); }

    void Mute(string input, bool muted)
    {
        CPH.ObsSendRaw("SetInputMute", "{\"inputName\":\"" + input + "\",\"inputMuted\":" + (muted ? "true" : "false") + "}");
    }
    void Pista1(string input, bool on)
    {
        CPH.ObsSendRaw("SetInputAudioTracks", "{\"inputName\":\"" + input + "\",\"inputAudioTracks\":{\"1\":" + (on ? "true" : "false") + "}}");
    }
    bool IsMuted(string input)
    {
        string r = CPH.ObsSendRaw("GetInputMute", "{\"inputName\":\"" + input + "\"}") ?? "";
        return r.Replace(" ", "").Contains("\"inputMuted\":true");
    }
}
