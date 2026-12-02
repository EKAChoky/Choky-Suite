# Configurar Streamer.bot para las alertas de Ciri

## 1. Encender el servidor WebSocket
**Servers/Clients → WebSocket Server**
- Address `127.0.0.1` · Port `8080` · Endpoint `/`
- Marca **Auto Start** y pulsa **Start Server**.

Comprobación: abre `03_Alertas\alertas.html` con doble clic. Abajo a la derecha debe decir **STREAMER.BOT: CONECTADO** (en verde).

## 2. Conectar las cuentas
**Platforms → Twitch / YouTube / Kick** → conecta la cuenta de broadcaster de cada una.

## 3. Crear la acción
**Actions** → clic derecho → **Add** → nombre: `Ciri - Alertas` → OK.
En **Sub-Actions**: clic derecho → **Core → C# → Execute C# Code** → borra lo que haya, pega todo `Ciri_Alertas.cs` → **Compile** (debe decir "Compiled successfully") → **Save and Compile**.

## 4. Añadir los triggers (a la misma acción)
En **Triggers**: clic derecho → añade cada uno:

**Twitch**
- Channel → Follow
- Chat → Cheer
- Subscriptions → Subscription · Resubscription · Gift Subscription · Gift Bomb
- Raid → Raid

**YouTube**
- Membership → New Sponsor · Membership Gift · Member Milestone
- Chat → Super Chat · Super Sticker

**Kick**
- Channel → Follow
- Subscriptions → Subscription · Resubscription · Gift Subscription · Mass Gift Subscription
- Kicks → Gifted

**Puntos del canal (Twitch y Kick)**
- Primero crea las recompensas en el panel de Twitch y de Kick con estos nombres: **Tarjeta roja** y **Maravillosa jugada**.
- Twitch → Channel Reward → Reward Redemption (elige las dos recompensas)
- Kick → Channel Reward → Reward Redemption (elige las dos recompensas)

La alerta se elige por el nombre de la recompensa. Para añadir otras, se edita la lista `REWARDS` en `alertas.html`.

## 5. Probar
Clic derecho sobre cualquier trigger → **Test Trigger**. La alerta debe salir en `alertas.html` / OBS.
Si algo no sale, mira **Action Queues / Log**: cada evento escribe una línea `[Ciri] …` con lo que mandó.
