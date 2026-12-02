/*  ChokyCarteles.jsx  —  Choky Studio v4.4 (M3)
    Panel de After Effects que crea los 9 Carteles como composiciones con controles de Gráficos esenciales
    y los exporta como plantillas .mogrt para editarlas en directo dentro de Premiere Pro.

    Uso:
      - Ventana > Ejecutar archivo de script… (o File > Scripts > Run Script File…) y elige este archivo, o
      - cópialo en  …/Adobe After Effects <versión>/Support Files/Scripts/ScriptUI Panels/  y ábrelo desde el menú Ventana (panel acoplable), o
      - sin abrir AE:  "AfterFX.exe" -r "ruta\ChokyCarteles.jsx"   (crea todo y exporta los .mogrt sin preguntar).
    Necesita After Effects 2020 (17.0) o posterior (estilos de texto por expresión, menús desplegables) y las fuentes
    Montserrat Black / ExtraBold instaladas en Windows (gratis en Google Fonts; ver GUIA_CARTELES.md).
    Modo automático: con la variable de entorno CHOKY_HEADLESS=1 crea los 36 carteles y exporta los .mogrt sin preguntar.
    Todo es código original: formas, textos, expresiones y animaciones. Nada de logos.
*/
(function ChokyCarteles(thisObj) {
    var VERSION = "4.4";
    var SIZES = [[2560, 1440, "2560x1440"], [1920, 1080, "1920x1080"], [3840, 2160, "3840x2160"], [1080, 1920, "1080x1920 vertical"]];
    var FPS = 60, DUR = 5, INTRO = 0.7, OUTRO = 0.6;
    var FONT_BLACK = "Montserrat-Black", FONT_XB = "Montserrat-ExtraBold";
    // temas: [nombre, caja, texto, acento, oscuro]
    var THEMES = [["Mis colores"], ["Amarillo", "#121316", "#FFFFFF", "#FFD400", "#111111"], ["Rojo", "#141414", "#FFFFFF", "#FF3B3B", "#111111"],
        ["Cian", "#0E1418", "#FFFFFF", "#2CE6FF", "#06222A"], ["Verde", "#0D140E", "#FFFFFF", "#7CFF6B", "#0A1A0A"], ["Blanco", "#FFFFFF", "#111111", "#E01E37", "#FFFFFF"]];
    var ENTRADAS = ["Pop con rebote", "Deslizar", "Escalar", "Elástico", "Barrido", "Ninguna"];
    var BORDES = ["Sin borde", "Fino", "Grueso", "Discontinuo", "Neón"];

    function hex(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255]; }
    function arr(c) { return "[" + c[0].toFixed(4) + "," + c[1].toFixed(4) + "," + c[2].toFixed(4) + ",1]"; }
    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }
    function fx(L) { return L.property("ADBE Effect Parade"); }
    function tr(L, n) { return L.property("ADBE Transform Group").property(n); }
    // ---------- controles (efectos de expresión en la capa CONTROLES) ----------
    function addSlider(L, name, v) { var e = fx(L).addProperty("ADBE Slider Control"); e.name = name; e.property(1).setValue(v); return e; }
    function addColor(L, name, h) { var e = fx(L).addProperty("ADBE Color Control"); e.name = name; e.property(1).setValue(hex(h)); return e; }
    function addCheck(L, name, on) { var e = fx(L).addProperty("ADBE Checkbox Control"); e.name = name; e.property(1).setValue(on ? 1 : 0); return e; }
    function addPoint(L, name, v) { var e = fx(L).addProperty("ADBE Point Control"); e.name = name; e.property(1).setValue(v); return e; }
    // (setPropertyParameters invalida la referencia: se vuelve a buscar por su índice y se le pone el nombre otra vez)
    function addDrop(L, name, items, v) { var e = fx(L).addProperty("ADBE Dropdown Control"), idx = e.propertyIndex;
        try { e.property(1).setPropertyParameters(items); } catch (err) { }
        var e2 = fx(L).property(idx); try { e2.name = name; } catch (err1) { } try { e2.property(1).setValue(v); } catch (err2) { } return e2; }
    function C(name) { return 'thisComp.layer("CONTROLES").effect(' + q(name) + ')(1)'; }
    // color por rol (1 caja, 2 texto, 3 acento, 4 oscuro): «Mis colores» = los controles; si no, el tema elegido
    function colorExpr(role) { var P = [], names = ["", "Color caja", "Color texto", "Color acento", "Color sobre acento"];
        for (var i = 1; i < THEMES.length; i++) P.push(arr(hex(THEMES[i][role])));
        return "var t=Math.round(" + C("Tema") + "); var P=[" + P.join(",") + "]; (t<=1)?" + C(names[role]) + ":P[Math.min(t-2," + (P.length - 1) + ")];"; }
    // fase de la animación (0→1 al entrar, 1→0 al salir) con la velocidad elegida; funciona aunque estires el clip en Premiere
    var PHASE = "var sp=Math.max(0.1," + C("Velocidad") + "/100), A=Math.max(0.05," + C("Duración entrada") + "), tin=time*sp, tout=(thisComp.duration-time)*sp;" +
        "var p=Math.max(0,Math.min(1,Math.min(tin/A,tout/A)));";
    var EASES = "function back(x){var s=1.70158*(" + C("Intensidad") + "/100+0.3);return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2);}" +
        "function expo(x){return x>=1?1:1-Math.pow(2,-10*x);}function elas(x){return x<=0?0:x>=1?1:Math.pow(2,-10*x)*Math.sin((x*10-0.75)*(2*Math.PI/3))+1;}";

    // ---------- piezas ----------
    function addControls(comp, o) {
        var L = comp.layers.addNull(comp.duration); L.name = "CONTROLES"; L.enabled = false; L.guideLayer = true;
        addDrop(L, "Tema", (function () { var a = []; for (var i = 0; i < THEMES.length; i++) a.push(THEMES[i][0]); return a; })(), 2);
        addColor(L, "Color caja", "#121316"); addColor(L, "Color texto", "#FFFFFF"); addColor(L, "Color acento", "#FFD400"); addColor(L, "Color sobre acento", "#111111");
        addDrop(L, "Borde", BORDES, o.borde || 1); addSlider(L, "Grosor del borde", o.bw || 6); addSlider(L, "Esquinas", o.radio === undefined ? 14 : o.radio);
        addSlider(L, "Opacidad de la caja", 94); addCheck(L, "Sombra", true);
        addSlider(L, "Tamaño del texto", o.size || 64); addSlider(L, "Ancho máximo (px)", o.maxw || 1100); addSlider(L, "Relleno", o.pad || 30); addCheck(L, "Mayúsculas", !!o.upper);
        addDrop(L, "Entrada", ENTRADAS, o.entrada || 1); addSlider(L, "Velocidad", 100); addSlider(L, "Duración entrada", INTRO); addSlider(L, "Intensidad", 100);
        addPoint(L, "Posición", [comp.width / 2, comp.height / 2]); addSlider(L, "Escala", 100); addSlider(L, "Inclinación", o.tilt || 0);
        for (var i = 0; o.checks && i < o.checks.length; i++) addCheck(L, o.checks[i][0], o.checks[i][1]);
        for (var j = 0; o.sliders && j < o.sliders.length; j++) addSlider(L, o.sliders[j][0], o.sliders[j][1]);
        return L;
    }
    function addMaster(comp) {
        var M = comp.layers.addNull(comp.duration); M.name = "MAESTRO"; M.enabled = false;
        tr(M, "ADBE Anchor Point").setValue([0, 0, 0]);
        tr(M, "ADBE Position").expression = PHASE + EASES + "var e=Math.round(" + C("Entrada") + "), o=" + C("Posición") + ", k=" + C("Intensidad") + "/100; var d=0;" +
            "if(e==2){ d=(1-expo(p))*thisComp.width*0.12*k; } [o[0]-d,o[1]];";
        tr(M, "ADBE Scale").expression = PHASE + EASES + "var e=Math.round(" + C("Entrada") + "), s=" + C("Escala") + "/100, f=1;" +
            "if(e==1) f=Math.max(0.001,back(p)); else if(e==3) f=0.6+0.4*expo(p); else if(e==4) f=Math.max(0.001,elas(p)); [100*s*f,100*s*f];";
        tr(M, "ADBE Rotate Z").expression = C("Inclinación");
        return M;
    }
    // opacidad de cada pieza: fundido de entrada/salida × «mostrar» (checkbox opcional)
    function fade(L, show) { tr(L, "ADBE Opacity").expression = PHASE + "var e=Math.round(" + C("Entrada") + "); var f=(e==6)?(p>0?1:0):Math.min(1,p*3);" +
        (show ? "if(" + C(show) + "==0) f=0;" : "") + "100*f;"; }
    // barrido: efecto «Barrido lineal» en cada pieza, solo con la entrada «Barrido»
    function wipe(L) { try { var w = fx(L).addProperty("ADBE Linear Wipe"); w.property(1).expression = PHASE + EASES + "(Math.round(" + C("Entrada") + ")==5)?100*(1-expo(p)):0;";
        w.property(2).setValue(270); w.property(3).setValue(30); } catch (err) { } }
    // texto editable (con *asteriscos*) + texto visible sin asteriscos, con salto de línea al ancho máximo y las *palabras* en acento
    function makeText(comp, M, name, label, def, o) {
        o = o || {};
        var E = comp.layers.addText(def); E.name = "EDITAR " + name; E.enabled = false; E.guideLayer = true;
        var V = comp.layers.addText(def); V.name = name; V.parent = M; tr(V, "ADBE Position").setValue([0, 0, 0]);
        var st = V.property("ADBE Text Properties").property("ADBE Text Document"), td = st.value;
        td.font = o.font || FONT_BLACK; td.fontSize = 64; td.applyFill = true; td.fillColor = [1, 1, 1]; td.applyStroke = false;
        td.justification = o.left ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY; try { td.tracking = o.track || 0; } catch (err) { } st.setValue(td);
        var size = "(" + C("Tamaño del texto") + "*" + (o.k || 1) + ")";
        st.expression = "var raw=String(thisComp.layer(" + q("EDITAR " + name) + ").text.sourceText).replace(/\\n/g,'\\r');" +
            (o.upper === false ? "" : (o.upper ? "raw=raw.toUpperCase();" : "if(" + C("Mayúsculas") + "==1) raw=raw.toUpperCase();")) +
            "var fs=" + size + ", N=Math.max(4,Math.floor(" + C("Ancho máximo (px)") + "*" + (o.wk || 1) + "/(fs*0.6)));" +
            "function wrap(s){ var w=s.split(' '), out='', line=0; for(var i=0;i<w.length;i++){ var L=w[i].replace(/\\*/g,'').length; if(i>0){ if(line+1+L>N){ out+='\\r'; line=0; } else { out+=' '; line+=1; } } out+=w[i]; line+=L; } return out; }" +
            "var ps=raw.split('\\r'); for(var j=0;j<ps.length;j++) ps[j]=wrap(ps[j]); var t=ps.join('\\r').replace(/\\*/g,'');" +
            "text.sourceText.style.setFontSize(fs).setText(t);";
        // color normal y color de acento (selector por expresión: carácter dentro de *…*)
        var base = o.color || 2;
        var an = V.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator"); an.name = "Color";
        var fc = an.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color"); fc.expression = colorExpr(base);
        an.property("ADBE Text Selectors").addProperty("ADBE Text Selector");   // todo el texto
        var an2 = V.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator"); an2.name = "Acento";
        var fc2 = an2.property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color"); fc2.expression = colorExpr(o.accent || 3);
        var sel = an2.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        try { sel.property("ADBE Text Range Type2").setValue(2); } catch (err) { }   // caracteres sin espacios
        sel.property("ADBE Text Expressible Amount").expression = "var s=String(thisComp.layer(" + q("EDITAR " + name) + ").text.sourceText), acc=false, k=0, r=0;" +
            "for(var i=0;i<s.length;i++){ var ch=s.charAt(i); if(ch=='*'){ acc=!acc; continue; } if(ch==' '||ch=='\\r'||ch=='\\n') continue; k++; if(k==textIndex){ r=acc?1:0; break; } } selectorValue*r;";
        // ancla: centrado (o a la izquierda) en su posición
        tr(V, "ADBE Anchor Point").expression = "var r=sourceRectAtTime(time,false); [" + (o.left ? "r.left" : "r.left+r.width/2") + ", r.top+r.height/2];";
        fade(V, o.show); wipe(V);
        // en Gráficos esenciales: el texto con asteriscos
        try { E.property("ADBE Text Properties").property("ADBE Text Document").addToMotionGraphicsTemplateAs(comp, label); } catch (err) { }
        return V;
    }
    // caja con tamaño automático: size/pos = expresiones; estilo de borde por desplegable
    function makeBox(comp, M, name, sizeExpr, posExpr, o) {
        o = o || {};
        var L = comp.layers.addShape(); L.name = name; L.parent = M; tr(L, "ADBE Position").setValue([0, 0, 0]); tr(L, "ADBE Anchor Point").setValue([0, 0, 0]);
        var g = L.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"); g.name = "Caja";
        var rect = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").expression = sizeExpr; rect.property("ADBE Vector Rect Position").expression = posExpr;
        rect.property("ADBE Vector Rect Roundness").expression = C("Esquinas");
        if (o.fill !== false) { var f = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill"); f.property("ADBE Vector Fill Color").expression = colorExpr(o.fill || 1);
            f.property("ADBE Vector Fill Opacity").expression = o.fillOp || C("Opacidad de la caja"); }
        if (o.stroke !== false) { var s = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); s.property("ADBE Vector Stroke Color").expression = colorExpr(o.stroke || 3);
            var bw = o.forceBorder ? "Math.max(" + C("Grosor del borde") + ",2)" : "(b==1?0:b==3?" + C("Grosor del borde") + "*2.2:" + C("Grosor del borde") + ")";
            s.property("ADBE Vector Stroke Width").expression = "var b=Math.round(" + C("Borde") + "); " + bw + ";";
            try { var d = s.property("ADBE Vector Stroke Dashes"); var d1 = d.addProperty("ADBE Vector Stroke Dash 1"); var g1 = d.addProperty("ADBE Vector Stroke Gap 1");
                d1.expression = "(Math.round(" + C("Borde") + ")==4)?" + C("Grosor del borde") + "*3.2:10000;"; g1.expression = "(Math.round(" + C("Borde") + ")==4)?" + C("Grosor del borde") + "*2.2:0;"; } catch (err) { } }
        if (o.glow !== false) { try { var gl = fx(L).addProperty("ADBE Glo2"); gl.property("ADBE Glo2-0003").expression = "(Math.round(" + C("Borde") + ")==5)?40:0;"; gl.property("ADBE Glo2-0004").expression = "(Math.round(" + C("Borde") + ")==5)?1.2:0;"; } catch (err) { } }
        if (o.shadow !== false) { try { var ds = fx(L).addProperty("ADBE Drop Shadow"); ds.property("ADBE Drop Shadow-0002").expression = "(" + C("Sombra") + "==1)?140:0;"; ds.property("ADBE Drop Shadow-0004").setValue(18); ds.property("ADBE Drop Shadow-0005").setValue(40); } catch (err) { } }
        if (o.rot) tr(L, "ADBE Rotate Z").expression = o.rot;
        fade(L, o.show); wipe(L); L.moveToEnd(); return L;   // las cajas, debajo de los textos (créalas de arriba abajo)
    }
    // medidas de texto (repetidas en cada expresión)
    function R(name) { return 'thisComp.layer(' + q(name) + ').sourceRectAtTime(time,false)'; }
    function SHOW(name) { return "(" + C(name) + "==1)"; }
    function protect(comp) { try { var a = new MarkerValue("Entrada"); a.duration = INTRO; a.protectedRegion = true; comp.markerProperty.setValueAtTime(0, a);
        var b = new MarkerValue("Salida"); b.duration = OUTRO; b.protectedRegion = true; comp.markerProperty.setValueAtTime(comp.duration - OUTRO, b); } catch (err) { } }
    function egp(comp, M, list) { // controles en Gráficos esenciales
        var L = comp.layer("CONTROLES"); for (var i = 0; i < list.length; i++) { try { fx(L).property(list[i]).property(1).addToMotionGraphicsTemplateAs(comp, list[i]); } catch (err) { } } }
    var COMMON_EGP = ["Tema", "Color caja", "Color texto", "Color acento", "Color sobre acento", "Borde", "Grosor del borde", "Esquinas", "Opacidad de la caja", "Sombra",
        "Tamaño del texto", "Ancho máximo (px)", "Relleno", "Mayúsculas", "Entrada", "Velocidad", "Duración entrada", "Intensidad", "Posición", "Escala", "Inclinación"];

    // ---------- los 9 carteles ----------
    var KINDS = [
        { id: "Consejo", o: { size: 64, maxw: 1050, pad: 30, entrada: 2, checks: [["Mostrar etiqueta", true]] }, build: function (comp, M) {
            var lab = makeText(comp, M, "ETIQUETA", "Etiqueta", "MI CONSEJO", { font: FONT_XB, k: 0.34, left: true, upper: true, color: 3, show: "Mostrar etiqueta", track: 140 });
            var txt = makeText(comp, M, "TEXTO", "Titular (*acento*)", "*No actualices* todavía", { left: true });
            var D = "var rl=" + R("ETIQUETA") + ", rm=" + R("TEXTO") + ", sl=" + SHOW("Mostrar etiqueta") + ", pad=" + C("Relleno") + ", fs=" + C("Tamaño del texto") + ";" +
                "var bar=fs*0.17, gap=pad*0.75, lh=sl?rl.height+fs*0.18:0, iw=Math.max(sl?rl.width:0,rm.width), bw=pad+bar+gap+iw+pad, bh=pad+lh+rm.height+pad;";
            makeBox(comp, M, "BARRA", D + "[bar,bh-pad*1.3];", D + "[-bw/2+pad+bar/2,0];", { fill: 3, stroke: false, shadow: false, glow: false });
            makeBox(comp, M, "CAJA", D + "[bw,bh];", "[0,0];", {});
            tr(lab, "ADBE Position").expression = D + "[-bw/2+pad+bar+gap,-bh/2+pad+rl.height/2];";
            tr(txt, "ADBE Position").expression = D + "[-bw/2+pad+bar+gap,-bh/2+pad+lh+rm.height/2];";
            egp(comp, M, ["Mostrar etiqueta"]); } },
        { id: "Capitulo", o: { size: 64, maxw: 1500, pad: 34, tilt: -3, upper: true, entrada: 5, radio: 4, checks: [["Mostrar etiqueta", true], ["Subrayado", true]], sliders: [["Ancho mínimo (px)", 0]] }, build: function (comp, M) {
            var lab = makeText(comp, M, "ETIQUETA", "Etiqueta", "PARTE 2 DE 7", { font: FONT_XB, k: 0.38, upper: true, color: 4, show: "Mostrar etiqueta", track: 100 });
            var txt = makeText(comp, M, "TEXTO", "Título (*acento*)", "LO QUE ARREGLA", { k: 1.3, color: 4, accent: 2 });
            var D = "var rl=" + R("ETIQUETA") + ", rm=" + R("TEXTO") + ", sl=" + SHOW("Mostrar etiqueta") + ", su=" + SHOW("Subrayado") + ", pad=" + C("Relleno") + ", fs=" + C("Tamaño del texto") + ";" +
                "var lh=sl?rl.height+fs*0.1:0, iw=Math.max(sl?rl.width:0,rm.width), bw=Math.max(iw+pad*3.2," + C("Ancho mínimo (px)") + "), bh=pad*1.1+lh+rm.height+(su?fs*0.42:0)+pad*1.1;";
            makeBox(comp, M, "BANDA", D + "[bw,bh];", "[0,0];", { fill: 3, stroke: 4 });
            tr(lab, "ADBE Position").expression = D + "[0,-bh/2+pad*1.1+rl.height/2];";
            tr(txt, "ADBE Position").expression = D + "[0,-bh/2+pad*1.1+lh+rm.height/2];";
            // subrayado discontinuo que se dibuja (Recortar trazados)
            var U = comp.layers.addShape(); U.name = "SUBRAYADO"; U.parent = M; tr(U, "ADBE Position").setValue([0, 0, 0]); tr(U, "ADBE Anchor Point").setValue([0, 0, 0]);
            var g = U.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"), p = g.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
            p.property("ADBE Vector Shape").expression = D + "var y=-bh/2+pad*1.1+lh+rm.height+fs*0.2; createPath([[-rm.width/2,y],[rm.width/2,y]],[],[],false);";
            var s = g.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); s.property("ADBE Vector Stroke Color").expression = colorExpr(4);
            s.property("ADBE Vector Stroke Width").expression = C("Tamaño del texto") + "*0.075;";
            try { var d = s.property("ADBE Vector Stroke Dashes"); d.addProperty("ADBE Vector Stroke Dash 1").expression = C("Tamaño del texto") + "*0.28;"; d.addProperty("ADBE Vector Stroke Gap 1").expression = C("Tamaño del texto") + "*0.16;"; } catch (err) { }
            var tm = g.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Trim");
            tm.property("ADBE Vector Trim End").expression = "var sp=Math.max(0.1," + C("Velocidad") + "/100), a=(time*sp-" + C("Duración entrada") + "*0.6)/0.7; 100*Math.max(0,Math.min(1,a));";
            fade(U, "Subrayado");
            egp(comp, M, ["Mostrar etiqueta", "Subrayado", "Ancho mínimo (px)"]); } },
        { id: "Dato", o: { size: 64, maxw: 1300, pad: 26, tilt: -4, upper: true, borde: 2, bw: 7, radio: 6, checks: [["Mostrar caja pequeña", true]], sliders: [["Inclinación caja pequeña", 6]] }, build: function (comp, M) {
            var big = makeText(comp, M, "DATO", "Dato (*acento*)", "8 AÑOS", { k: 1.7, color: 3, accent: 2 });
            var small = makeText(comp, M, "CONTEXTO", "Texto de abajo (*acento*)", "ROCKSTAR NO QUIERE ESPERAR TANTO", { font: FONT_XB, k: 0.46, wk: 0.85, show: "Mostrar caja pequeña" });
            var D = "var r1=" + R("DATO") + ", r2=" + R("CONTEXTO") + ", s2=" + SHOW("Mostrar caja pequeña") + ", pad=" + C("Relleno") + ";" +
                "var w1=r1.width+pad*2.2, h1=r1.height+pad*1.4, w2=r2.width+pad*1.6, h2=r2.height+pad*1.1, gh=h1+(s2?h2*0.82:0), y1=-gh/2+h1/2, x2=-w1/2+w1*0.12+w2/2, y2=y1+h1*0.4+h2/2;";
            makeBox(comp, M, "CAJA", D + "[w1,h1];", D + "[0,y1];", { fill: 4, stroke: 3, forceBorder: true });
            makeBox(comp, M, "CAJA PEQUEÑA", D + "[w2,h2];", D + "[x2,y2];", { fill: 4, stroke: 3, forceBorder: true, show: "Mostrar caja pequeña",
                rot: C("Inclinación caja pequeña") });
            tr(big, "ADBE Position").expression = D + "[0,y1];"; tr(small, "ADBE Position").expression = D + "[x2,y2];";
            tr(small, "ADBE Rotate Z").expression = C("Inclinación caja pequeña");
            egp(comp, M, ["Mostrar caja pequeña", "Inclinación caja pequeña"]); } },
        { id: "Noticia", o: { size: 40, maxw: 1400, pad: 16, borde: 2, bw: 8, radio: 6, entrada: 3,
            checks: [["Mostrar fuente", true], ["Mostrar esquinas", true], ["Mostrar pegatina", true], ["Oscurecer alrededor", false]],
            sliders: [["Marco ancho %", 62], ["Marco alto %", 58], ["Zona X %", 55], ["Zona Y %", 28], ["Zona ancho %", 32], ["Zona alto %", 34], ["Oscuridad %", 55]] }, build: function (comp, M) {
            var F = "var fw=thisComp.width*" + C("Marco ancho %") + "/100, fh=thisComp.height*" + C("Marco alto %") + "/100, bw=" + C("Grosor del borde") + ", pad=" + C("Relleno") + ";";
            // oscurecer: rectángulo de toda la pantalla menos el hueco (Fusionar trazados: restar)
            var Dm = comp.layers.addShape(); Dm.name = "OSCURECER"; Dm.parent = M; tr(Dm, "ADBE Anchor Point").setValue([0, 0, 0]); tr(Dm, "ADBE Position").setValue([0, 0, 0]);
            var dg = Dm.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"), r1 = dg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
            r1.property("ADBE Vector Rect Size").expression = "[thisComp.width*4,thisComp.height*4];";
            var r2 = dg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect"); r2.property("ADBE Vector Rect Size").expression = F + "[fw,fh];";
            try { var mg = dg.property("ADBE Vectors Group").addProperty("ADBE Vector Filter - Merge"); mg.property("ADBE Vector Merge Type").setValue(3); } catch (err) { }
            var df = dg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill"); df.property("ADBE Vector Fill Color").setValue([0, 0, 0]);
            df.property("ADBE Vector Fill Opacity").expression = C("Oscuridad %"); fade(Dm, "Oscurecer alrededor");
            makeBox(comp, M, "MARCO", F + "[fw+bw,fh+bw];", "[0,0];", { fill: false, stroke: 3, forceBorder: true, shadow: false });
            var cap = makeText(comp, M, "FUENTE", "Fuente / pie (*acento*)", "OUTPUT LAG · 30/11/2026", { font: FONT_XB, k: 0.62, left: true, upper: true, color: 3, accent: 2, show: "Mostrar fuente", track: 60 });
            var D = F + "var rc=" + R("FUENTE") + ", cw=rc.width+pad*2, ch=rc.height+pad*1.2, cy=fh/2+bw*1.5+ch/2;";
            makeBox(comp, M, "CAJA FUENTE", D + "[cw,ch];", D + "[-fw/2-bw+cw/2,cy];", { fill: 4, stroke: false, show: "Mostrar fuente", glow: false });
            tr(cap, "ADBE Position").expression = D + "[-fw/2-bw+pad,cy];";
            // esquinas que señalan una zona
            var Z = F + "var zx=-fw/2+fw*" + C("Zona X %") + "/100, zy=-fh/2+fh*" + C("Zona Y %") + "/100, zw=fw*" + C("Zona ancho %") + "/100, zh=fh*" + C("Zona alto %") + "/100, L=Math.min(zw,zh)*0.24;";
            var B = comp.layers.addShape(); B.name = "ESQUINAS"; B.parent = M; tr(B, "ADBE Anchor Point").setValue([0, 0, 0]); tr(B, "ADBE Position").setValue([0, 0, 0]);
            var bg = B.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"), corners = [["zx,zy+L", "zx,zy", "zx+L,zy"], ["zx+zw-L,zy", "zx+zw,zy", "zx+zw,zy+L"], ["zx+zw,zy+zh-L", "zx+zw,zy+zh", "zx+zw-L,zy+zh"], ["zx+L,zy+zh", "zx,zy+zh", "zx,zy+zh-L"]];
            for (var i = 0; i < 4; i++) { var pp = bg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group"); pp.property("ADBE Vector Shape").expression = Z + "createPath([[" + corners[i].join("],[") + "]],[],[],false);"; }
            var bs = bg.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); bs.property("ADBE Vector Stroke Color").expression = colorExpr(3); bs.property("ADBE Vector Stroke Width").expression = C("Grosor del borde") + "*1.3;";
            tr(B, "ADBE Scale").expression = "var s=100+2.5*Math.sin(time*5); [s,s];"; fade(B, "Mostrar esquinas");
            // pegatina inclinada
            var st = makeText(comp, M, "PEGATINA", "Texto de la pegatina", "= AMPLIAR EL JUEGO", { k: 0.95, color: 4, accent: 4, upper: true, show: "Mostrar pegatina", wk: 0.5 });
            var S = F + "var rs=" + R("PEGATINA") + ", sw=rs.width+pad*2.4, sh=rs.height+pad*1.4, sx=fw/2-sw*0.35, sy=fh/2-sh*0.1;";
            makeBox(comp, M, "CAJA PEGATINA", S + "[sw,sh];", S + "[sx,sy];", { fill: 3, stroke: 4, forceBorder: true, show: "Mostrar pegatina", rot: "-6" });
            tr(st, "ADBE Position").expression = S + "[sx,sy];"; tr(st, "ADBE Rotate Z").setValue(-6);
            Dm.moveToEnd();   // el oscurecido, debajo de todo
            egp(comp, M, ["Mostrar fuente", "Mostrar esquinas", "Mostrar pegatina", "Oscurecer alrededor", "Marco ancho %", "Marco alto %", "Zona X %", "Zona Y %", "Zona ancho %", "Zona alto %", "Oscuridad %"]); } },
        { id: "Palabra", o: { size: 90, maxw: 1000, pad: 26, tilt: -6, upper: true, borde: 2, bw: 8, radio: 10 }, build: function (comp, M) {
            var txt = makeText(comp, M, "TEXTO", "Palabra (*acento*)", "¡OJO!", { color: 4, accent: 2 });
            var D = "var r=" + R("TEXTO") + ", pad=" + C("Relleno") + ", w=r.width+pad*2.2, h=r.height+pad*1.3, o=" + C("Grosor del borde") + "*1.8;";
            makeBox(comp, M, "CAJA", D + "[w,h];", "[0,0];", { fill: 3, stroke: 4 });
            makeBox(comp, M, "SOMBRA DESPLAZADA", D + "[w,h];", D + "[o,o];", { fill: 4, stroke: false, fillOp: "100", shadow: false, glow: false });
            tr(txt, "ADBE Position").setValue([0, 0, 0]); } },
        { id: "Paso", o: { size: 56, maxw: 1050, pad: 26, entrada: 2, sliders: [["Número", 1]], checks: [["Mostrar etiqueta", true]] }, build: function (comp, M) {
            var num = makeText(comp, M, "NUMERO", "Número", "1", { k: 1.5, color: 4, accent: 4, upper: false });
            var lab = makeText(comp, M, "ETIQUETA", "Etiqueta", "PASO 1", { font: FONT_XB, k: 0.36, left: true, upper: true, color: 3, show: "Mostrar etiqueta", track: 120 });
            var txt = makeText(comp, M, "TEXTO", "Texto (*acento*)", "Abre los *ajustes* del juego", { left: true });
            var D = "var rn=" + R("NUMERO") + ", rl=" + R("ETIQUETA") + ", rm=" + R("TEXTO") + ", sl=" + SHOW("Mostrar etiqueta") + ", pad=" + C("Relleno") + ", fs=" + C("Tamaño del texto") + ";" +
                "var lh=sl?rl.height+fs*0.15:0, bh=Math.max(lh+rm.height+pad*2, rn.height+pad*1.2), bs=Math.max(bh,rn.width+pad*1.6), iw=Math.max(sl?rl.width:0,rm.width), w=bs+pad*0.6+pad+iw+pad, x0=-w/2, bx=x0+bs+pad*0.6, bw2=w-bs-pad*0.6;";
            makeBox(comp, M, "INSIGNIA", D + "[bs,bh];", D + "[x0+bs/2,0];", { fill: 3, stroke: 4 });
            makeBox(comp, M, "CAJA", D + "[bw2,bh];", D + "[bx+bw2/2,0];", {});
            tr(num, "ADBE Position").expression = D + "[x0+bs/2,0];";
            tr(lab, "ADBE Position").expression = D + "[bx+pad,-bh/2+pad+rl.height/2];";
            tr(txt, "ADBE Position").expression = D + "[bx+pad,-bh/2+pad+lh+rm.height/2];";
            egp(comp, M, ["Mostrar etiqueta"]); } },
        { id: "AntesDespues", o: { size: 50, maxw: 700, pad: 26, borde: 2, bw: 5, entrada: 3 }, build: function (comp, M) {
            var la = makeText(comp, M, "ETIQUETA 1", "Etiqueta 1", "ANTES", { font: FONT_XB, k: 0.4, left: true, upper: true, color: 2, track: 120 });
            var ta = makeText(comp, M, "TEXTO 1", "Antes (*acento*)", "45 FPS y tirones", { left: true });
            var lb = makeText(comp, M, "ETIQUETA 2", "Etiqueta 2", "DESPUÉS", { font: FONT_XB, k: 0.4, left: true, upper: true, color: 3, track: 120 });
            var tb = makeText(comp, M, "TEXTO 2", "Después (*acento*)", "*90 FPS* estables", { left: true });
            var D = "var a1=" + R("ETIQUETA 1") + ", a2=" + R("TEXTO 1") + ", b1=" + R("ETIQUETA 2") + ", b2=" + R("TEXTO 2") + ", pad=" + C("Relleno") + ", fs=" + C("Tamaño del texto") + ";" +
                "var wA=Math.max(a1.width,a2.width)+pad*2, wB=Math.max(b1.width,b2.width)+pad*2, hh=Math.max(a1.height+a2.height,b1.height+b2.height)+fs*0.15+pad*2, gap=fs*1.4, w=wA+gap+wB, xa=-w/2, xb=-w/2+wA+gap;";
            makeBox(comp, M, "CAJA 1", D + "[wA,hh];", D + "[xa+wA/2,0];", { stroke: 2 });
            makeBox(comp, M, "CAJA 2", D + "[wB,hh];", D + "[xb+wB/2,0];", { forceBorder: true });
            tr(la, "ADBE Position").expression = D + "[xa+pad,-hh/2+pad+a1.height/2];"; tr(ta, "ADBE Position").expression = D + "[xa+pad,-hh/2+pad+a1.height+fs*0.15+a2.height/2];";
            tr(lb, "ADBE Position").expression = D + "[xb+pad,-hh/2+pad+b1.height/2];"; tr(tb, "ADBE Position").expression = D + "[xb+pad,-hh/2+pad+b1.height+fs*0.15+b2.height/2];";
            var A = comp.layers.addShape(); A.name = "FLECHA"; A.parent = M; tr(A, "ADBE Anchor Point").setValue([0, 0, 0]); tr(A, "ADBE Position").setValue([0, 0, 0]);
            var ag = A.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group"), ap = ag.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
            ap.property("ADBE Vector Shape").expression = D + "var cx=xa+wA+gap/2; createPath([[cx-fs*0.18,-fs*0.38],[cx+fs*0.18,0],[cx-fs*0.18,fs*0.38]],[],[],false);";
            var as = ag.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); as.property("ADBE Vector Stroke Color").expression = colorExpr(3); as.property("ADBE Vector Stroke Width").expression = C("Tamaño del texto") + "*0.14;";
            try { as.property("ADBE Vector Stroke Line Cap").setValue(2); as.property("ADBE Vector Stroke Line Join").setValue(2); } catch (err) { }
            fade(A); } },
        { id: "Cita", o: { size: 52, maxw: 1050, pad: 34, entrada: 3, checks: [["Mostrar autor", true]] }, build: function (comp, M) {
            var txt = makeText(comp, M, "TEXTO", "Cita (*acento*)", "Esto *no es* un parche, es otro juego", { font: FONT_XB, left: true, upper: false });
            var au = makeText(comp, M, "AUTOR", "Autor", "— Choky", { font: FONT_XB, k: 0.42, left: true, upper: false, color: 2, show: "Mostrar autor" });
            var qm = makeText(comp, M, "COMILLAS", "Comillas", "“", { k: 1.6, color: 3, upper: false });
            var D = "var rm=" + R("TEXTO") + ", ra=" + R("AUTOR") + ", sa=" + SHOW("Mostrar autor") + ", pad=" + C("Relleno") + ", fs=" + C("Tamaño del texto") + ", qq=fs*1.6;" +
                "var w=pad*2+Math.max(rm.width,sa?ra.width:0)+qq*0.35, h=pad*1.3+qq*0.35+rm.height+(sa?ra.height+fs*0.35:0)+pad, x0=-w/2+pad+qq*0.35, y0=-h/2+pad*1.3+qq*0.3;";
            makeBox(comp, M, "CAJA", D + "[w,h];", "[0,0];", {});
            tr(txt, "ADBE Position").expression = D + "[x0,y0+rm.height/2];"; tr(au, "ADBE Position").expression = D + "[x0+fs*0.8,y0+rm.height+fs*0.05+ra.height/2];";
            tr(qm, "ADBE Position").expression = D + "[-w/2+pad*0.6+qq*0.2,-h/2+pad*0.2+qq*0.3];";
            egp(comp, M, ["Mostrar autor"]); } },
        { id: "Subtitulo", o: { size: 72, maxw: 1700, pad: 20, upper: true, radio: 14, entrada: 3, checks: [["Placa oscura", false]] }, build: function (comp, M) {
            var txt = makeText(comp, M, "TEXTO", "Subtítulo (*acento*)", "Esto *lo cambia todo*", { color: 2, accent: 3 });
            try { var ds = fx(txt).addProperty("ADBE Drop Shadow"); ds.property("ADBE Drop Shadow-0002").setValue(190); ds.property("ADBE Drop Shadow-0004").setValue(6); ds.property("ADBE Drop Shadow-0005").setValue(24); } catch (err) { }
            var D = "var r=" + R("TEXTO") + ", pad=" + C("Relleno") + ";";
            makeBox(comp, M, "PLACA", D + "[r.width+pad*2,r.height+pad*1.2];", "[0,0];", { stroke: false, show: "Placa oscura", glow: false });
            egp(comp, M, ["Placa oscura"]); } }
    ];

    function buildOne(spec, W, H, sizeName, folder) {
        var name = "Cartel " + spec.id + " " + sizeName;
        var comp = app.project.items.addComp(name, W, H, 1, DUR, FPS); comp.motionBlur = true; try { comp.shutterAngle = 180; comp.shutterPhase = -90; } catch (err) { }
        if (folder) comp.parentFolder = folder;
        var o = {}; for (var kk in spec.o) o[kk] = spec.o[kk]; if (W < H) { o.maxw = Math.round(W * 0.82); }   // vertical: ancho máximo del vertical (copia: no cambia los demás tamaños)
        addControls(comp, o); var M = addMaster(comp);
        spec.build(comp, M);
        for (var i = 1; i <= comp.numLayers; i++) { var L = comp.layer(i); if (L.name !== "CONTROLES" && L.name !== "MAESTRO") try { L.motionBlur = true; } catch (err) { } }
        protect(comp); egp(comp, M, COMMON_EGP);
        try { comp.motionGraphicsTemplateName = "Choky " + spec.id + " " + sizeName; } catch (err) { }
        return comp;
    }
    function exportMogrt(comp, dir) { try { var f = new Folder(dir); if (!f.exists) f.create(); var p = dir + "/" + comp.name.replace(/[^A-Za-z0-9_ -]+/g, "_") + ".mogrt";
        var ok = comp.exportAsMotionGraphicsTemplate(true, p); return ok ? p : null; } catch (err) { return null; } }
    function run(opts) {
        app.beginUndoGroup("Choky Carteles");
        var report = [], folder = app.project.items.addFolder("Choky Carteles v" + VERSION);
        var outDir = opts.outDir || (File($.fileName).parent.fsName + "/mogrt");
        for (var s = 0; s < SIZES.length; s++) { if (!opts.sizes[s]) continue;
            for (var k = 0; k < KINDS.length; k++) { if (!opts.kinds[k]) continue;
                try { var comp = buildOne(KINDS[k], SIZES[s][0], SIZES[s][1], SIZES[s][2], folder); var p = opts.mogrt ? exportMogrt(comp, outDir) : null;
                    report.push("OK  " + comp.name + (opts.mogrt ? (p ? "  ->  " + p : "  (no se pudo exportar el .mogrt)") : "")); }
                catch (e) { report.push("ERROR " + KINDS[k].id + " " + SIZES[s][2] + ": " + e.toString()); } } }
        app.endUndoGroup();
        try { var lf = new File(outDir + "/informe.txt"); new Folder(outDir).create(); lf.encoding = "UTF-8"; lf.open("w"); lf.write("Choky Carteles v" + VERSION + "\n" + report.join("\n")); lf.close(); } catch (err) { }
        return report;
    }

    // ---------- panel ----------
    if ($.getenv && $.getenv("CHOKY_HEADLESS") === "1") { if (!app.project) app.newProject(); run({ sizes: [true, true, true, true], kinds: [true, true, true, true, true, true, true, true, true], mogrt: true }); return; }
    var pal = (thisObj instanceof Panel) ? thisObj : new Window("palette", "Choky Carteles v" + VERSION, undefined, { resizeable: true });
    pal.orientation = "column"; pal.alignChildren = ["fill", "top"];
    pal.add("statictext", undefined, "Crea los 9 carteles con controles en Gráficos esenciales:");
    var gk = pal.add("panel", undefined, "Carteles"); gk.alignChildren = ["left", "top"]; var kc = [];
    for (var i = 0; i < KINDS.length; i++) { var cb = gk.add("checkbox", undefined, KINDS[i].id); cb.value = true; kc.push(cb); }
    var gs = pal.add("panel", undefined, "Tamaños (60 fps, desenfoque de movimiento)"); gs.alignChildren = ["left", "top"]; var sc = [];
    for (var j = 0; j < SIZES.length; j++) { var cs = gs.add("checkbox", undefined, SIZES[j][2]); cs.value = j === 0; sc.push(cs); }
    var mg = pal.add("checkbox", undefined, "Exportar también los .mogrt (carpeta «mogrt» junto al script)"); mg.value = true;
    var btn = pal.add("button", undefined, "Crear carteles"); var out = pal.add("edittext", undefined, "", { multiline: true, scrolling: true }); out.preferredSize = [360, 140];
    btn.onClick = function () { if (!app.project) app.newProject(); var ks = [], ss = []; for (var a = 0; a < kc.length; a++) ks.push(kc[a].value); for (var b = 0; b < sc.length; b++) ss.push(sc[b].value);
        var r = run({ sizes: ss, kinds: ks, mogrt: mg.value }); out.text = r.join("\n"); };
    pal.layout.layout(true); pal.onResizing = pal.onResize = function () { this.layout.resize(); };
    if (pal instanceof Window) { pal.center(); pal.show(); }
})(this);
