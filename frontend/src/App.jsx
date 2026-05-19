import { useState, useRef, useEffect } from "react";

// Maintain a persistent SESSION_ID per reload sequence to safeguard backend history integrity
const SESSION_ID = "session_" + Date.now();

export default function App() {
  // 1. Retrieve cached conversation strings from LocalStorage on component initialization
  const [mensajes, setMensajes] = useState(() => {
    const guardados = localStorage.getItem("chat_inventory_history");
    return guardados ? JSON.parse(guardados) : [
      {
        tipo: "agente",
        texto: "🌿 Hola, Santiago. Soy tu analista de inventario HomeWay. ¿Qué producto de acabados u hogar deseas gestionar hoy?",
        toolUsada: null,
      },
    ];
  });

  const [input, setInput] = useState("");
  const [modoVoz, setModoVoz] = useState(false);
  const [cargando, setCargando] = useState(false);
  const chatRef = useRef(null);
  const audioRef = useRef(null);

  // 2. Automatically synchronize messages state modifications with the browser cache pipeline
  useEffect(() => {
    localStorage.setItem("chat_inventory_history", JSON.stringify(mensajes));
  }, [mensajes]);

  // Enforce immediate, smooth scroll viewport updates to the bottom when new nodes render
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTo({
        top: chatRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [mensajes, cargando]);

  const enviarMensaje = async () => {
    const texto = input.trim();
    if (!texto || cargando) return;

    setMensajes((prev) => [...prev, { tipo: "usuario", texto, toolUsada: null }]);
    setInput("");
    setCargando(true);

    try {
      const res = await fetch("http://localhost:3000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: texto, sessionId: SESSION_ID }),
      });

      const data = await res.json();
      const respuesta = data.respuesta || "Sin respuesta del agente.";
      const toolUsada = data.toolUsada || null;

      setMensajes((prev) => [...prev, { tipo: "agente", texto: respuesta, toolUsada }]);

      // Trigger asynchronous TTS voice stream dispatch if Audio Mode is toggled active
      if (modoVoz) {
        const ttsRes = await fetch("http://localhost:3000/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texto: respuesta }),
        });
        const blob = await ttsRes.blob();
        const url = URL.createObjectURL(blob);
        audioRef.current.src = url;
        audioRef.current.play();
      }
    } catch (error) {
      setMensajes((prev) => [
        ...prev,
        { tipo: "agente", texto: "Error de conexión con el servidor de bases de datos.", toolUsada: null },
      ]);
    } finally {
      setCargando(false);
    }
  };

  // Erase the locally cached conversation payload and reload layout state
  const limpiarHistorial = () => {
    if (confirm("¿Deseas reiniciar la sesión de chat y borrar el historial?")) {
      localStorage.removeItem("chat_inventory_history");
      window.location.reload();
    }
  };

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden" 
         style={{ background: "linear-gradient(135deg, #FAF5E9 0%, #EFEBE0 100%)", fontFamily: "'Poppins', sans-serif" }}>
      
      {/* CABECERA PREMIUM */}
      <header className="flex-none py-4 px-6 md:px-12 flex justify-between items-center shadow-lg border-b border-emerald-700/20 z-10" 
              style={{ background: "linear-gradient(90deg, #008740 0%, #00a852 100%)" }}>
        <div className="flex flex-col">
          <h1 className="text-xl md:text-2xl font-bold text-white tracking-wide drop-shadow-sm">
            Inventory<span style={{ color: "#FFCC00" }}>Voice</span>Agent
          </h1>
          <span className="text-[10px] text-emerald-100 font-semibold uppercase tracking-widest">HomeWay Analytics Division</span>
        </div>

        {/* Controles: Limpiar y Toggle de Modo */}
        <div className="flex items-center gap-3">
          <button 
            onClick={limpiarHistorial}
            className="text-[10px] bg-red-700/30 hover:bg-red-700/50 text-white px-3 py-2 rounded-xl font-bold uppercase tracking-wider transition-all border border-white/10"
          >
            🗑️ Limpiar Chat
          </button>

          <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md p-1.5 rounded-full px-4 border border-white/10 shadow-inner">
            <span className="hidden md:block text-xs font-bold text-white tracking-wide uppercase">{modoVoz ? "🔊 Audio Activo" : "📝 Modo Texto"}</span>
            <button
              onClick={() => setModoVoz(!modoVoz)}
              className="w-12 h-6 rounded-full relative transition-all duration-300"
              style={{ background: modoVoz ? "#FFCC00" : "rgba(255,255,255,0.25)" }}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-md transition-all duration-300 ${modoVoz ? "left-7" : "left-1"}`} />
            </button>
          </div>
        </div>
      </header>

      {/* CUERPO CENTRAL DE MENSAJES (SCROLL INDEPENDIENTE) */}
      <main ref={chatRef} className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
          {mensajes.map((msg, i) => (
            <div key={i} className={`flex flex-col w-full ${msg.tipo === "usuario" ? "items-end" : "items-start"}`}>
              
              {/* Badge Dinámico de Herramientas de la Rúbrica */}
              {msg.toolUsada && (
                <div className="mb-2 flex items-center gap-2 px-3 py-1 rounded-lg border text-[10px] font-bold uppercase tracking-wider shadow-sm"
                  style={{ background: "#FFFFFF", borderColor: "#FFCC00", color: "#008740" }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>⚙️ Sistema: {msg.toolUsada}</span>
                </div>
              )}

              {/* Burbujas de Diálogo con Sombras, Gradientes y Soporte de Saltos de Línea */}
              <div 
                className="max-w-[85%] md:max-w-[75%] px-6 py-3.5 rounded-2xl text-sm md:text-base leading-relaxed whitespace-pre-line"
                style={
                  msg.tipo === "usuario" 
                  ? { 
                      background: "linear-gradient(135deg, #FFD633 0%, #FFCC00 100%)", 
                      color: "#1F2937", 
                      borderBottomRightRadius: "4px",
                      boxShadow: "0 4px 15px rgba(255, 204, 0, 0.25)"
                    } 
                  : { 
                      background: "linear-gradient(135deg, #008740 0%, #00a852 100%)", 
                      color: "#FFFFFF", 
                      borderBottomLeftRadius: "4px",
                      boxShadow: "0 4px 15px rgba(0, 135, 64, 0.15)"
                    }
                }
              >
                {msg.texto}
              </div>
              
              <span className="text-[9px] mt-1.5 px-1 font-bold uppercase tracking-widest text-gray-400">
                {msg.tipo === "usuario" ? "👤 Operador" : "🤖 Analista IA"}
              </span>
            </div>
          ))}

          {/* Animación del Estado de Carga */}
          {cargando && (
            <div className="flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-widest p-2 rounded-lg max-w-xs" style={{ color: "#008740" }}>
              <div className="flex space-x-1">
                <div className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span>Consultando inventario real...</span>
            </div>
          )}
        </div>
      </main>

      {/* ÁREA DE ENTRADA FIJA Y FLOTANTE */}
      <footer className="flex-none p-4 md:p-6" style={{ background: "transparent" }}>
        <div className="max-w-4xl mx-auto flex gap-3 p-2 bg-white/70 backdrop-blur-md rounded-2xl border shadow-lg" style={{ borderColor: "rgba(0,135,64,0.1)" }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && enviarMensaje()}
            placeholder="Consulte existencias de materiales o registre movimientos de stock..."
            className="flex-1 bg-transparent rounded-xl px-4 py-3 outline-none text-sm font-medium text-gray-700 placeholder-gray-400"
          />
          <button
            onClick={enviarMensaje}
            disabled={cargando}
            className="px-6 md:px-8 rounded-xl font-bold uppercase tracking-widest text-xs transition-all hover:brightness-105 active:scale-95 disabled:opacity-50 shadow-md"
            style={{ background: "#FFCC00", color: "#1F2937" }}
          >
            Enviar
          </button>
        </div>
      </footer>

      <audio ref={audioRef} hidden />
    </div>
  );
}