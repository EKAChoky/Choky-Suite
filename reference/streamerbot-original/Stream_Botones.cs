// =====================================================================
//  Stream - Botones  (carpeta "Stream" del Stream Deck)
//  Un solo codigo; el boton se elige por el NOMBRE de la accion:
//    "Stream - Clip 1 min"     -> guarda el ultimo minuto (bufer de repeticion de OBS)
//    "Stream - Marcador"       -> marcador en Twitch (para buscar el momento en el VOD)
//    "Stream - Mute micro"     -> silencia / activa tu micro
//    "Stream - Escena Juego"   -> cambia a la escena "3. Juego"
//    "Stream - Escena Pausa"   -> cambia a la escena "5. Pausa"
// =====================================================================
using System;

public class CPHInline
{
    const string MIC = "Captura de entrada audio";

    public bool Execute()
    {
        string name = (args.ContainsKey("actionName") ? args["actionName"].ToString() : "").ToLowerInvariant();

        if (name.Contains("clip"))
        {
            string st = CPH.ObsSendRaw("GetReplayBufferStatus", "{}") ?? "";
            if (!st.Replace(" ", "").Contains("\"outputActive\":true"))
            {
                CPH.ObsSendRaw("StartReplayBuffer", "{}");
                CPH.LogInfo("[Stream] El bufer no estaba encendido: lo enciendo (el siguiente clip ya guardara hasta 1 min)");
                return true;
            }
            CPH.ObsSendRaw("SaveReplayBuffer", "{}");
            CPH.LogInfo("[Stream] Clip del ultimo minuto guardado");
        }
        else if (name.Contains("marcador"))
        {
            CPH.CreateStreamMarker("Stream Deck " + DateTime.Now.ToString("HH:mm"));
            CPH.LogInfo("[Stream] Marcador creado en Twitch");
        }
        else if (name.Contains("mute"))
        {
            CPH.ObsSendRaw("ToggleInputMute", "{\"inputName\":\"" + MIC + "\"}");
            CPH.LogInfo("[Stream] Micro silenciado/activado");
        }
        else if (name.Contains("juego")) CPH.ObsSetScene("3. Juego");
        else if (name.Contains("pausa")) CPH.ObsSetScene("5. Pausa");
        else if (name.Contains("charla") || name.Contains("chatting")) CPH.ObsSetScene("2. Just Chatting");
        return true;
    }

}
