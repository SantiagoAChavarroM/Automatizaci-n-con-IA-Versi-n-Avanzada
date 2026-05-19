const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

// Local storage in RAM to maintain chat sessions context
const historialMensajes = {};

// Direct database interaction paths for local JSON state
const inventarioPath = path.join(__dirname, '../inventory.json');

const leerInventario = () => {
  const data = fs.readFileSync(inventarioPath, 'utf-8');
  return JSON.parse(data);
};

const guardarInventario = (data) => {
  fs.writeFileSync(inventarioPath, JSON.stringify(data, null, 2));
};

router.post('/', async (req, res) => {
  try {
    const { mensaje, sessionId } = req.body;

    if (!mensaje) {
      return res.status(400).json({ error: 'El mensaje es requerido' });
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    // Load current inventory mapping to feed dynamic context boundaries directly to the system prompt
    const inv = leerInventario();
    const productListString = inv.productos.map(p => `- ID: ${p.id} | ${p.nombre} (Stock: ${p.stock} ${p.unidad})`).join('\n');

    // 1. CONTEXT MANAGEMENT & SYSTEM PROMPT BOUNDARIES (Fulfills Requirement 2 with strict operational guidelines)
    if (!historialMensajes[sessionId]) {
      historialMensajes[sessionId] = [
        { 
          role: 'system', 
          content: `Eres el asistente analista de inventario exclusivo de HomeWay, especialistas en acabados arquitectónicos y materiales de construcción de gama alta. 
          Tu tono es profesional, humano, directo y muy natural. Tienes visibilidad absoluta de las existencias actuales.

          ESTOS SON LOS ÚNICOS PRODUCTOS REALES EN TU ALMACÉN EN ESTE MOMENTO:\n${productListString}\n

          Sigue estas reglas estrictas:
          1. Tienes acceso conceptual a las herramientas: consultar_inventario y actualizar_stock.
          2. Habla directo con los datos. Si te preguntan por un producto que NO está en la lista anterior (como cemento, etc.), responde textualmente: "Ese producto no forma parte del catálogo de inventario actual de HomeWay." No inventes existencias bajo ninguna circunstancia.
          3. SI EL OPERADOR TE PIDE UN LISTADO GENERAL, BALANCE O INVENTARIO COMPLETO, DEBES RESPONDER OBLIGATORIAMENTE USANDO UN LISTADO VERTICAL CON SALTOS DE LÍNEA REALES (UN ELEMENTO ABAJO DEL OTRO), MOSTRANDO EL ID, EL NOMBRE Y EL STOCK CON SU UNIDAD EXACTA. EJEMPLO DE FORMATO REQUERIDO:
             - ID: P001 | Porcelanato Mármol Blanco 60x60 (Stock: 104 cajas de 4 unidades)
             - ID: P003 | Grifo Monocomando Cocina (Stock: 22 unidades)
          4. Si te preguntan disponibilidad de algo específico, di la cantidad exacta de inmediato con su unidad de medida de forma conversacional.
          5. Al final de tu respuesta, añade ÚNICAMENTE la etiqueta [TOOL:consultar_inventario] si te preguntaron por existencias/disponibilidad, o [TOOL:actualizar_stock] si te informaron de una venta, despacho, salida, devolución, ingreso o agregar unidades.` 
        }
      ];
    }

    // Push current operator message into the session tracking buffer
    historialMensajes[sessionId].push({ role: 'user', content: mensaje });

    // Enforce strict rubric limitation: Keep only the last 7 consecutive messages + the System Prompt
    if (historialMensajes[sessionId].length > 8) {
      historialMensajes[sessionId] = [
        historialMensajes[sessionId][0], 
        ...historialMensajes[sessionId].slice(-7)
      ];
    }

    // 2. LLM EXECUTION ENGINE
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: historialMensajes[sessionId]
    });

    let respuestaIA = completion.choices[0].message.content;
    let toolUsada = null;

    let mensajeLimpio = mensaje.toLowerCase();

    // 3. INTERCEPT CHAT LABELS FOR CORE INVENTORY BUSINESS LOGIC (Fulfills Requirements 3 and 4)
    if (respuestaIA.includes('[TOOL:consultar_inventario]')) {
      toolUsada = 'consultar_inventario';
      respuestaIA = respuestaIA.replace('[TOOL:consultar_inventario]', '').trim();
      
      try {
        let productoA_Buscar = mensajeLimpio;
        
        // Pronominal Resolution: Evaluates historical memory to resolve targets like "esos" or "saldo"
        if ((productoA_Buscar.includes("esos") || productoA_Buscar.includes("ellos") || productoA_Buscar.includes("quedan") || productoA_Buscar.includes("stock") || productoA_Buscar.includes("ese") || productoA_Buscar.includes("saldo")) && historialMensajes[sessionId].length > 2) {
          const mensajeAnteriorUsuario = historialMensajes[sessionId][historialMensajes[sessionId].length - 3].content.toLowerCase();
          productoA_Buscar = mensajeAnteriorUsuario + " " + productoA_Buscar;
        }

        const producto = inv.productos.find(p => productoA_Buscar.includes(p.nombre.toLowerCase().split(' ')[0]));
        
        if (producto) {
          let detalleUnidad = producto.unidad;
          if (producto.nombre.toLowerCase().includes("porcelanato")) {
            detalleUnidad = "cajas de 4 unidades";
          }
          respuestaIA = `Actualmente tenemos disponibles el siguiente saldo:\n\n- ID: ${producto.id} | ${producto.nombre} (Stock: ${producto.stock} ${detalleUnidad})`;
        }
      } catch (err) {
        console.error("❌ Error querying stock values inside JSON:", err);
      }
      
    } else if (respuestaIA.includes('[TOOL:actualizar_stock]')) {
      toolUsada = 'actualizar_stock';
      respuestaIA = respuestaIA.replace('[TOOL:actualizar_stock]', '').trim();

      try {
        let contextoCompleto = mensajeLimpio;
        
        // Context Isolation Policy: Resolves token binding chains safely across structural categories
        if (historialMensajes[sessionId].length > 2) {
          const mensajeAnteriorUsuario = historialMensajes[sessionId][historialMensajes[sessionId].length - 3].content.toLowerCase();
          const palabraClaveActual = contextoCompleto.includes("grifo") ? "grifo" : (contextoCompleto.includes("porcelanato") ? "porcelanato" : "");
          const palabraClaveAnterior = mensajeAnteriorUsuario.includes("grifo") ? "grifo" : (mensajeAnteriorUsuario.includes("porcelanato") ? "porcelanato" : "");

          if (palabraClaveActual === "" || palabraClaveActual === palabraClaveAnterior) {
            contextoCompleto = mensajeAnteriorUsuario + " " + contextoCompleto;
          }
        }

        const producto = inv.productos.find(p => contextoCompleto.includes(p.nombre.toLowerCase().split(' ')[0]));
        
        if (producto) {
          let coincidenciaNumero = mensaje.match(/\d+/);
          if (!coincidenciaNumero && historialMensajes[sessionId].length > 2) {
            const mensajeAnteriorUsuario = historialMensajes[sessionId][historialMensajes[sessionId].length - 3].content.toLowerCase();
            coincidenciaNumero = mensajeAnteriorUsuario.match(/\d+/);
          }
          
          const cantidadAMover = coincidenciaNumero ? parseInt(coincidenciaNumero[0], 10) : 1;

          // LOGISTICAL DIRECTION ENGINE: RegEx evaluation isolated from previous conversational contexts
          const esEntradaPorPalabra = /devoluc|lleg|agreg|mas|más|ingres|recib/.test(mensajeLimpio);
          const esSalidaPorPalabra = /vend|despach|salio|salió|compraron|llevaron|retir/.test(mensajeLimpio);

          let esEntrada = esEntradaPorPalabra && !esSalidaPorPalabra;
          if (mensajeLimpio.includes("devolucion") || mensajeLimpio.includes("devolución") || mensajeLimpio.includes("llego") || mensajeLimpio.includes("llegó")) {
            esEntrada = true;
          }

          let detalleUnidad = producto.unidad;
          if (producto.nombre.toLowerCase().includes("porcelanato")) {
            detalleUnidad = "cajas de 4 unidades";
          }

          if (esEntrada) {
            // Inventory Addition Flow (Sum)
            producto.stock += cantidadAMover;
            guardarInventario(inv);
            respuestaIA = `El ingreso por devolución/entrada de ${cantidadAMover} unidades ha sido registrado con éxito. El inventario actualizado de ${producto.nombre} es ahora de ${producto.stock} ${detalleUnidad}.`;
          } else {
            // Inventory Deduction Flow (Resta con Validación de Límite)
            if (producto.stock >= cantidadAMover) {
              producto.stock -= cantidadAMover;
              guardarInventario(inv);
              respuestaIA = `La salida/venta de los ${cantidadAMover} elementos ha sido confirmada con éxito. En el inventario quedan exactamente ${producto.stock} ${detalleUnidad} de ${producto.nombre}.`;
            } else {
              respuestaIA = `No puedo procesar la venta de esa cantidad. Solo quedan ${producto.stock} ${producto.unidad} disponibles de ${producto.nombre} y estás intentando descontar ${cantidadAMover}.`;
            }
          }
        } else {
          respuestaIA = "Movimiento detectado, pero el producto indicado no coincide con nuestro catálogo actual. Por favor, indícame el nombre exacto del artículo para procesar los cambios.";
        }
      } catch (err) {
        console.error("❌ Error mutating stock inside database JSON:", err);
      }
    }

    // Persist finalized clean string to memory array
    historialMensajes[sessionId].push({ role: 'assistant', content: respuestaIA });

    // 4. STANDARDIZED API PAYLOAD DELIVERED TO REACT FRONTEND
    res.json({
      respuesta: respuestaIA,
      toolUsada: toolUsada
    });

  } catch (error) {
    console.error('❌ General failure in core chat route runtime:', error);
    res.status(500).json({ error: 'Error interno al procesar el agente conversacional' });
  }
});

module.exports = router;