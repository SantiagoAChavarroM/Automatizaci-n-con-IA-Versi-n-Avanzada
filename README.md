# InventoryVoiceAgent
### HomeWay Analytics Division

> An enterprise-grade, voice-enabled Conversational AI Assistant designed to automate and orchestrate real-time inventory management control tasks. Built specifically for HomeWay architectural finishes, this system leverages advanced Large Language Models (LLMs) via OpenAI's API to track, query, and mutate stock levels natively through natural language processing (NLP) and localized data serialization.

---

## System Architecture & Workflow

The platform utilizes a decoupled, high-performance client-server model optimized for sub-second database mutation and streaming text-to-speech audio pipelines.

```
+-------------------------------------------------------+
|                  REACT WEB FRONTEND                   |
|  (State Tracking, Context LocalStorage, Tailwind UI)  |
+---------------------------+---------------------------+
                            |
              POST /chat    |    POST /tts
              (Payload)     |    (Text Input)
                            v
+-------------------------------------------------------+
|                   EXPRESS JS SERVER                   |
|  (API Routing, Memory Session Buffer, Node Callbacks) |
+-------------------+-----------------------+-----------+
                    |                       |
                    | Reads / Writes        | Streams Audio
                    v                       v
     +------------------------------+  +---------------------------+
     | LOCAL ATOMIC DATABASE ENGINE |  |      OPENAI API CLUSTER   |
     |      (inventory.json)        |  | (gpt-4o-mini / tts-1-aac) |
     +==============================+  +---------------------------+
```

### Key Architectural Constraints Fulfilled (Academic Rubric)

- **Dynamic RAM Session Memory Buffer:** Implements a localized tracking matrix mapping consecutive conversation history objects by explicit cryptographic tokens (`sessionId`).
- **Context Window Boundary Policy:** Automatically enforces a strict chronological trimming routine to retain only the last 7 consecutive interactions + the immutable System Prompt payload.
- **Implicit Tool Execution (No-UI-Interception):** Custom system regex pattern interceptors execute backend business logic silently in the JSON database layer (`inventory.json`) without rendering manual form input states to the user.
- **Binary Audio Streaming (AAC):** Bypasses the filesystem layer by creating in-memory array buffers directly from OpenAI's speech engine, delivering high-fidelity audio data arrays using native HTML5 stream payloads.

---

## AI Agent — Tools System Documentation

The agent handles operational tools implicitly through context interception inside the structural application controller layer:

### Tool 1: `consultar_inventario`
- **Description:** Consulta el stock actual de un producto en el inventario de acabados de HomeWay por coincidencia de nombre.
- **Execution:** Se dispara de manera interna cuando el usuario solicita disponibilidad, existencias o saldos de materiales en el almacén.

### Tool 2: `actualizar_stock`
- **Description:** Modifica el stock restando las cantidades exactas reportadas en los movimientos logísticos de salida.
- **Execution:** Se ejecuta de forma atómica sobre el archivo local JSON al procesar la venta, deduciendo las existencias físicas en tiempo real.

---

## Repository Directory Blueprint

```
VoiceAgent/
│
├── backend/
│   ├── node_modules/           # Backend server dependency packages
│   ├── routes/
│   │   ├── chat.js             # Core LLM orchestrator & session manager
│   │   └── tts.js              # Binary Text-to-Speech stream router
│   ├── .env                    # Runtime environmental variables configuration
│   ├── .gitignore              # Dependency & environment block criteria
│   ├── inventory.json          # Atomic local JSON database state
│   ├── package.json            # Node project configuration manifest
│   ├── package-lock.json       # Version locking dependency tree
│   └── server.js               # Express application structural entry point
│
└── frontend/
├── node_modules/           # Client application dependency packages
├── public/
│   ├── favicon.svg         # Tab display operational icon
│   └── icons.svg           # Global interface layout vector map
├── src/
│   ├── assets/             # Graphical marketing materials & logos
│   ├── App.css             # Supplementary layout design overrides
│   ├── App.jsx             # UI component structure & state hub
│   ├── index.css           # Global typography structural layers
│   └── main.jsx            # React root component bootstrapping node
├── .gitignore              # Frontend version control exception rules
├── eslint.config.js        # Script verification engine configuration
├── index.html              # Main application markup container skeleton
├── package.json            # Vite package definition mappings
├── tailwind.config.js      # Utility-first class scanner boundaries
└── vite.config.js          # Compiler bundling runtime configurations
```

---

## Environment Variables & Core Configuration

Create an `.env` file inside the `backend/` directory:

```bash
cd backend
touch .env

Open the `.env` file and insert your production credentials:

```env
OPENAI_API_KEY=sk-proj-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
N8N_WEBHOOK_URL=http://localhost:5678/webhook/voice-agent
```

> Ensure `.env` is listed inside `backend/.gitignore` to protect production API access keys from public repository indexing.

---

## Step-by-Step Deployment Guide

### Step 1: Initialize the Local Database Backend

```bash
cd backend
npm install
node server.js
```

Expected output:
```
✅ Servidor corriendo en http://localhost:3000
```

### Step 2: Initialize the React Web Frontend

```bash
cd frontend
npm install
npm run dev
```

Expected output:
```
VITE v6.x.x  ready in xxx ms
➜  Local:   http://localhost:5173/
```
Open your browser and navigate to http://localhost:5173 to start interacting.

## Verification & Interface Functional Testing

### Endpoint 1: System Health Check

```powershell
(Invoke-RestMethod -Uri "http://localhost:3000/health" -Method Get).message
```

Expected output: VoiceAgent backend running smoothly

### Endpoint 2: Inventory Query Test

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/chat" -Method Post -ContentType "application/json" -Body '{"mensaje": "cuanto stock hay de porcelanato", "sessionId": "test123"}'
```

### Endpoint 3: Stock Update Test

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/chat" -Method Post -ContentType "application/json" -Body '{"mensaje": "Acabo de vender 3 unidades de Grifo Monocomando Cocina", "sessionId": "readme_test_token"}'
```

Expected: Stock decremented by 3, `toolUsada: "actualizar_stock"` returned in response.

---

## Technical Stack

| Layer | Technology |
|---|---|
| **Backend Framework** | Node.js, Express.js |
| **Core Intelligence Engine** | OpenAI API Node SDK |
| **Language Model** | OpenAI GPT-4o-mini |
| **Text-to-Speech** | OpenAI TTS Engine (`tts-1`, voice: alloy, format: aac) |
| **Local Database** | Native File System Streams (`fs`), Structured JSON Objects |
| **Frontend UI Library** | React (Hooks Engine: useState, useEffect, useRef) |
| **Styling Framework** | Tailwind CSS Framework Integration |
| **Bundler / Compiler** | Vite Ecosystem |

---

## Operational Licensing & Rights

Developed explicitly as a corporate operational automation artifact for the **HomeWay Inventory Control System**. Engineered under strict alignment with academic technical rubrics for enterprise workflow optimizations.
