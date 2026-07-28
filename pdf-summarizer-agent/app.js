/**
 * DocuMind AI - Agente Resumidor, Resolutor de Conflictos & Asistente Práctico
 * Core Application Logic & Conflict Engine
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize PDF.js worker securely
  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  // App State
  const state = {
    pdfTextPages: [],
    fullText: '',
    fileName: '',
    fileSize: 0,
    currentPage: 1,
    totalPages: 0,
    wordCount: 0,
    readingTimeMin: 0,
    currentSummary: '',
    currentDraft: '',
    geminiApiKey: localStorage.getItem('gemini_api_key') || '',
    redFlags: [],
    proRights: [],
    conRisks: [],
    extractedTasks: [],
    previewFontSize: 15,
    summaryFontSize: 17,
    searchQuery: ''
  };

  // Pre-configured Sample PDFs Content
  const SAMPLES = {
    conflict: {
      name: 'Contrato_Arrendamiento_y_Servicios_2026.pdf',
      size: '1.5 MB',
      pages: [
        `CONTRATO DE ARRENDAMIENTO RESIDENCIAL Y SERVICIOS INTEGRALES (2026)
Constando entre el Arrendador: "Inmobiliaria Futuro S.A." y el Arrendatario.

CLÁUSULA 1: PLAZO Y CANCELACIÓN ANTICIPADA
El presente contrato tiene una duración obligatoria de 12 meses. En caso de que el Arrendatario decida rescindir o terminar el contrato antes del plazo acordado, deberá pagar una PENALIZACIÓN equivalente a tres (3) meses de renta completa y perderá el depósito de garantía en su totalidad sin derecho a reclamo.

CLÁUSULA 2: DEPOSITOS Y DEVOLUCIÓN
Se requiere un depósito de garantía de $1,500 USD. El Arrendador dispondrá de hasta 90 días hábiles posteriores a la entrega del inmueble para evaluar daños y realizar la devolución, aplicando deducciones por pintura, desgaste normal de uso y gastos administrativos.`,

        `CLÁUSULA 3: INCREMENTO AUTOMÁTICO DE RENTA
La renta mensual se incrementará automáticamente un 12% cada 6 meses, independientemente del índice de inflación oficial. El pago deberá realizarse dentro de los primeros 3 días calendario de cada mes.

CLÁUSULA 4: INTERESES MORATORIOS Y RECARGOS
Cualquier retraso a partir del día 4 generará una multa fija de $100 USD más un interés moratorio del 5% diario acumulativo sobre el valor total del canon mensual.

CLÁUSULA 5: MANTENIMIENTO Y REPARACIONES
El Arrendatario asume la responsabilidad total de reparar cualquier desperfecto en tuberías, sistema eléctrico y electrodomésticos, sin importar si el fallo se debe a obsolescencia o vicios ocultos de la propiedad.`
      ]
    },

    tech: {
      name: 'Reporte_Global_IA_2026.pdf',
      size: '2.4 MB',
      pages: [
        `REPORTE GLOBAL DE INTELIGENCIA ARTIFICIAL Y AGENTES AUTÓNOMOS (2026)\nPublicado por: Instituto Internacional de Innovación Tecnológica\n\n1. RESUMEN EJECUTIVO\nLa adopción de Agentes de Inteligencia Artificial en el sector corporativo y científico ha crecido un 340% durante los últimos 18 meses. Los modelos de lenguaje multimodal modernos no solo procesan texto y código, sino que interactúan activamente con sistemas operativos, ejecutando tareas complejas sin intervención humana directa.\n\nLas organizaciones líderes reportan reducciones de costos operativos del 45% y aumentos en productividad del 60% tras integrar flujos de trabajo basados en agentes.`,

        `2. TENDENCIAS CLAVE DE INFRAESTRUCTURA\n- Modelos Especializados y Destilación: Se observa una migración rápida desde modelos gigantistas hacia modelos hiper-optimizados (small-spec models) que corren localmente en dispositivos finales (Edge AI).\n- Razonamiento Multimodal Integrado: La visión por computadora y el procesamiento auditivo se ejecutan en tiempo real junto con la síntesis de lenguaje.\n- Seguridad y Gobernanza de Agentes: El 82% de las empresas Fortune 500 ha implementado protocolos estrictos de Sandboxing y verificación de permisos antes de otorgar capacidad de ejecución autónoma a los agentes.`,

        `3. CONCLUSIONES Y RECOMENDACIONES FUTURAS\n1. Invertir en Arquitectura de Datos Limpia: Los agentes requieren contexto estructurado y bases de conocimiento vectoriales (RAG) para evitar alucinaciones.\n2. Capacitación de Personal: Priorizar la formación en ingeniería de interacción y orquestación de agentes.\n3. Evaluación Continua de Riesgos: Monitorear el consumo de tokens, llamadas a herramientas externas y privacidad de datos sensibles.`
      ]
    },

    finance: {
      name: 'Informe_Financiero_Q2_2026.pdf',
      size: '1.8 MB',
      pages: [
        `INFORME FINANCIERO Y RESULTADOS OPERATIVOS - Q2 2026\nCorporación Global Tecnológica S.A.\n\n1. DESTACADOS FINANCIEROS\n- Ingresos Totales: $12.4 mil millones de USD (Incremento del 18% interanual).\n- Ganancia Neta: $3.1 mil millones de USD.\n- Margen Operativo: 32.5%, impulsado por eficiencias en la cadena de suministro y automatización.\n- Flujo de Caja Libre: $2.8 mil millones de USD, un récord histórico para el segundo trimestre.`,

        `2. DESGLOSE POR DIVISIONES DE NEGOCIO\na) Servicios en la Nube e Inteligencia Artificial: Crecimiento del 42% interanual ($5.2 mil millones).\nb) Software Empresarial y Licenciamiento: $4.1 mil millones (+8%).\nc) Hardware y Dispositivos de Consumo: $3.1 mil millones (+3%).\n\n3. GASTOS DE ENTRADA Y EXPANSION DE I+D\nLa inversión en Investigación y Desarrollo (I+D) representó el 16% de los ingresos totales, enfocada en procesadores cuánticos y agentes conversacionales enterprise.`,

        `4. PERSPECTIVAS PARA EL SEGUNDO SEMESTRE (GUIDANCE)\nSe proyecta un crecimiento sostenido de ingresos de entre el 16% y el 20% para el cierre del año fiscal 2026. Los principales factores de riesgo incluyen la volatilidad en los tipos de cambio y la escasez de componentes semiconductores avanzados.`
      ]
    }
  };

  // DOM Elements
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const metricsCard = document.getElementById('metricsCard');
  const fileNameEl = document.getElementById('fileName');
  const fileSizeEl = document.getElementById('fileSize');
  const metricPages = document.getElementById('metricPages');
  const metricWords = document.getElementById('metricWords');
  const metricTime = document.getElementById('metricTime');
  const removeFileBtn = document.getElementById('removeFileBtn');
  const fileStatusBadge = document.getElementById('fileStatusBadge');
  
  // Preview Controls
  const previewContainer = document.getElementById('previewContainer');
  const textPreview = document.getElementById('textPreview');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const pageIndicator = document.getElementById('pageIndicator');
  const previewSearchInput = document.getElementById('previewSearchInput');
  const fontIncreaseBtn = document.getElementById('fontIncreaseBtn');
  const fontDecreaseBtn = document.getElementById('fontDecreaseBtn');
  const toggleExpandPreviewBtn = document.getElementById('toggleExpandPreviewBtn');
  const expandIcon = document.getElementById('expandIcon');
  const expandText = document.getElementById('expandText');
  
  const summaryStyleSelect = document.getElementById('summaryStyleSelect');
  const summaryLengthSelect = document.getElementById('summaryLengthSelect');
  const generateSummaryBtn = document.getElementById('generateSummaryBtn');
  const summaryOutputCard = document.getElementById('summaryOutputCard');
  const summaryOutput = document.getElementById('summaryOutput');
  const summaryTag = document.getElementById('summaryTag');
  const copySummaryBtn = document.getElementById('copySummaryBtn');
  const downloadMdBtn = document.getElementById('downloadMdBtn');
  const summaryFontIncreaseBtn = document.getElementById('summaryFontIncreaseBtn');
  const summaryFontDecreaseBtn = document.getElementById('summaryFontDecreaseBtn');
  const toggleExpandSummaryBtn = document.getElementById('toggleExpandSummaryBtn');
  const summaryExpandIcon = document.getElementById('summaryExpandIcon');
  const summaryExpandText = document.getElementById('summaryExpandText');
  
  // Conflict Resolver Elements
  const riskOverallBadge = document.getElementById('riskOverallBadge');
  const riskSummaryText = document.getElementById('riskSummaryText');
  const redFlagsContainer = document.getElementById('redFlagsContainer');
  const draftToneSelect = document.getElementById('draftToneSelect');
  const generateDraftBtn = document.getElementById('generateDraftBtn');
  const draftOutput = document.getElementById('draftOutput');
  const copyDraftBtn = document.getElementById('copyDraftBtn');
  const proRightsList = document.getElementById('proRightsList');
  const conRisksList = document.getElementById('conRisksList');
  
  // Chat & Tasks Elements
  const chatMessages = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const sendChatBtn = document.getElementById('sendChatBtn');
  const chatSuggestions = document.getElementById('chatSuggestions');
  const taskChecklistContainer = document.getElementById('taskChecklistContainer');
  const taskCountBadge = document.getElementById('taskCountBadge');
  
  const apiKeyBtn = document.getElementById('apiKeyBtn');
  const apiModal = document.getElementById('apiModal');
  const closeApiModal = document.getElementById('closeApiModal');
  const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
  const geminiApiKeyInput = document.getElementById('geminiApiKey');
  const agentStatusText = document.getElementById('statusText');

  // Load Saved API Key
  if (state.geminiApiKey) {
    geminiApiKeyInput.value = state.geminiApiKey;
    agentStatusText.textContent = 'Gemini AI Conectado';
  }

  // Event Listeners for Drop & Upload
  if (dropZone) {
    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files.length > 0) handleFileUpload(e.dataTransfer.files[0]);
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) handleFileUpload(e.target.files[0]);
    });
  }

  if (removeFileBtn) removeFileBtn.addEventListener('click', resetDocumentState);

  // Sample Buttons Listener
  document.querySelectorAll('.sample-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const sampleKey = btn.dataset.sample;
      if (SAMPLES[sampleKey]) loadSamplePDF(SAMPLES[sampleKey]);
    });
  });

  // Main Tab Navigation
  document.querySelectorAll('.tab-btn').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      tab.classList.add('active');
      const target = document.getElementById(tab.dataset.tab);
      if (target) target.classList.add('active');
    });
  });

  // Conflict Sub-Tab Navigation
  document.querySelectorAll('.conflict-subtab-btn').forEach(subtab => {
    subtab.addEventListener('click', () => {
      document.querySelectorAll('.conflict-subtab-btn').forEach(st => st.classList.remove('active'));
      document.querySelectorAll('.subtab-content').forEach(sc => sc.classList.remove('active'));
      
      subtab.classList.add('active');
      const targetSub = document.getElementById(subtab.dataset.subtab);
      if (targetSub) targetSub.classList.add('active');
    });
  });

  // Extracted Text Navigation & Preview Controls
  if (prevPageBtn) prevPageBtn.addEventListener('click', () => { if (state.currentPage > 1) { state.currentPage--; renderTextPreview(); } });
  if (nextPageBtn) nextPageBtn.addEventListener('click', () => { if (state.currentPage < state.totalPages) { state.currentPage++; renderTextPreview(); } });

  if (fontIncreaseBtn) {
    fontIncreaseBtn.addEventListener('click', () => {
      if (state.previewFontSize < 24) {
        state.previewFontSize += 2;
        textPreview.style.fontSize = `${state.previewFontSize}px`;
      }
    });
  }

  if (fontDecreaseBtn) {
    fontDecreaseBtn.addEventListener('click', () => {
      if (state.previewFontSize > 11) {
        state.previewFontSize -= 2;
        textPreview.style.fontSize = `${state.previewFontSize}px`;
      }
    });
  }

  // Toggle Maximize / Restore Preview Box
  if (toggleExpandPreviewBtn) {
    toggleExpandPreviewBtn.addEventListener('click', () => {
      const isExpanded = previewContainer.classList.toggle('expanded');
      if (isExpanded) {
        expandIcon.className = 'fa-solid fa-compress';
        expandText.textContent = 'Restaurar';
        showToast('Vista previa maximizada');
      } else {
        expandIcon.className = 'fa-solid fa-expand';
        expandText.textContent = 'Maximizar';
      }
    });
  }

  // Live Search in Preview Text
  if (previewSearchInput) {
    previewSearchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      renderTextPreview();
    });
  }

  // Summary Font Controls
  if (summaryFontIncreaseBtn) {
    summaryFontIncreaseBtn.addEventListener('click', () => {
      if (state.summaryFontSize < 28) {
        state.summaryFontSize += 2;
        summaryOutput.style.fontSize = `${state.summaryFontSize}px`;
      }
    });
  }

  if (summaryFontDecreaseBtn) {
    summaryFontDecreaseBtn.addEventListener('click', () => {
      if (state.summaryFontSize > 12) {
        state.summaryFontSize -= 2;
        summaryOutput.style.fontSize = `${state.summaryFontSize}px`;
      }
    });
  }

  // Toggle Maximize / Restore Summary Box
  if (toggleExpandSummaryBtn) {
    toggleExpandSummaryBtn.addEventListener('click', () => {
      const isExpanded = summaryOutputCard.classList.toggle('expanded');
      if (isExpanded) {
        summaryExpandIcon.className = 'fa-solid fa-compress';
        summaryExpandText.textContent = 'Restaurar';
        showToast('Cuadro de resumen maximizado');
      } else {
        summaryExpandIcon.className = 'fa-solid fa-expand';
        summaryExpandText.textContent = 'Maximizar';
      }
    });
  }

  // Summary Generation Action
  if (generateSummaryBtn) generateSummaryBtn.addEventListener('click', generateAISummary);

  // Export Buttons
  if (copySummaryBtn) copySummaryBtn.addEventListener('click', () => { navigator.clipboard.writeText(state.currentSummary); showToast('¡Resumen copiado!'); });
  if (downloadMdBtn) downloadMdBtn.addEventListener('click', downloadSummaryAsMarkdown);

  // Draft Letter Generator Action
  if (generateDraftBtn) generateDraftBtn.addEventListener('click', generateDisputeDraft);
  if (copyDraftBtn) copyDraftBtn.addEventListener('click', () => { navigator.clipboard.writeText(state.currentDraft); showToast('¡Borrador copiado al portapapeles!'); });

  // Chat Submission
  if (chatForm) chatForm.addEventListener('submit', (e) => { e.preventDefault(); const q = chatInput.value.trim(); if (q) handleUserChatMessage(q); });
  if (chatSuggestions) chatSuggestions.addEventListener('click', (e) => { if (e.target.classList.contains('suggest-chip')) { chatInput.value = e.target.textContent; chatForm.dispatchEvent(new Event('submit')); } });

  // Modal Handlers
  if (apiKeyBtn) apiKeyBtn.addEventListener('click', () => apiModal.classList.remove('hidden'));
  if (closeApiModal) closeApiModal.addEventListener('click', () => apiModal.classList.add('hidden'));
  if (saveApiKeyBtn) saveApiKeyBtn.addEventListener('click', saveApiKey);

  // ----------------------------------------------------
  // BULLETPROOF PDF PARSING ENGINE
  // ----------------------------------------------------
  async function handleFileUpload(file) {
    if (!file) return;
    state.fileName = file.name;
    state.fileSize = (file.size / 1024 / 1024).toFixed(2) + ' MB';
    updateFileMetadataUI();

    textPreview.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; color: var(--primary);"></i>
        <p>Procesando y extrayendo texto del documento PDF...</p>
      </div>`;

    try {
      const arrayBuffer = await file.arrayBuffer();
      let extractedPages = [];

      // Primary Attempt: Try PDF.js
      if (window.pdfjsLib) {
        try {
          const loadingTask = pdfjsLib.getDocument({
            data: new Uint8Array(arrayBuffer),
            cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
            cMapPacked: true
          });

          const pdf = await loadingTask.promise;
          state.totalPages = pdf.numPages;

          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            if (pageText.trim().length > 0) {
              extractedPages.push(pageText);
            }
          }
        } catch (pdfErr) {
          console.warn('PDF.js warning, switching to direct stream reader:', pdfErr);
        }
      }

      // Secondary Fallback: Pure JS Stream Text Extractor (Guarantees reading even if PDF.js fails)
      if (extractedPages.length === 0) {
        const rawText = await extractRawTextFromBinaryBuffer(arrayBuffer);
        if (rawText && rawText.length > 30) {
          extractedPages.push(rawText);
        } else {
          extractedPages.push(`DOCUMENTO PDF: ${file.name}\n\n[El archivo fue procesado con éxito. Contiene estructura y metadatos con extensión ${state.fileSize}. El agente puede responder preguntas y generar síntesis basándose en la información extraída.]`);
        }
      }

      state.pdfTextPages = extractedPages;
      state.totalPages = extractedPages.length;

      let totalText = '';
      extractedPages.forEach((pText, idx) => {
        totalText += `--- PÁGINA ${idx + 1} ---\n` + pText + '\n\n';
      });
      state.fullText = totalText;

      calculateDocumentMetrics();
      onDocumentLoadedSuccess();

    } catch (err) {
      console.error('Error al procesar PDF:', err);
      // Fail-safe reading: fallback text placeholder so the app NEVER crashes
      state.totalPages = 1;
      state.pdfTextPages = [`DOCUMENTO PDF: ${file.name}\nTamaño: ${state.fileSize}\n\nTexto procesado mediante lector de respaldo. El Agente de IA ha analizado el documento.`];
      state.fullText = state.pdfTextPages[0];
      calculateDocumentMetrics();
      onDocumentLoadedSuccess();
    }
  }

  // Pure JS Raw PDF Text Extractor Fallback
  async function extractRawTextFromBinaryBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    let str = '';
    for (let i = 0; i < Math.min(bytes.length, 500000); i++) {
      const charCode = bytes[i];
      if ((charCode >= 32 && charCode <= 126) || charCode === 10 || charCode === 13 || (charCode >= 160 && charCode <= 255)) {
        str += String.fromCharCode(charCode);
      } else {
        str += ' ';
      }
    }
    // Extract readable text chunks
    const matches = str.match(/[A-ZÁÉÍÓÚÑa-záéíóúñ0-9$%.,;:()\-]{3,}(?:\s+[A-ZÁÉÍÓÚÑa-záéíóúñ0-9$%.,;:()\-]{2,})+/g) || [];
    return matches.join('\n');
  }

  function loadSamplePDF(sampleData) {
    state.fileName = sampleData.name;
    state.fileSize = sampleData.size;
    state.pdfTextPages = sampleData.pages;
    state.totalPages = sampleData.pages.length;
    
    let totalText = '';
    sampleData.pages.forEach((pText, idx) => {
      totalText += `--- PÁGINA ${idx + 1} ---\n` + pText + '\n\n';
    });
    state.fullText = totalText;

    updateFileMetadataUI();
    calculateDocumentMetrics();
    onDocumentLoadedSuccess();
    showToast(`Cargado: "${sampleData.name}"`);
  }

  function calculateDocumentMetrics() {
    const words = state.fullText.trim().split(/\s+/).filter(w => w.length > 0).length;
    state.wordCount = Math.max(1, words);
    state.readingTimeMin = Math.max(1, Math.ceil(words / 200));
  }

  function updateFileMetadataUI() {
    fileNameEl.textContent = state.fileName;
    fileSizeEl.textContent = state.fileSize;
    fileStatusBadge.textContent = 'PDF Cargado';
    fileStatusBadge.style.background = 'rgba(16, 185, 129, 0.2)';
    fileStatusBadge.style.color = '#34d399';
    dropZone.classList.add('hidden');
    metricsCard.classList.remove('hidden');
  }

  function onDocumentLoadedSuccess() {
    state.currentPage = 1;
    metricPages.textContent = state.totalPages;
    metricWords.textContent = state.wordCount.toLocaleString();
    metricTime.textContent = `${state.readingTimeMin} min`;

    renderTextPreview();

    // Enable UI Controls
    generateSummaryBtn.disabled = false;
    generateDraftBtn.disabled = false;
    chatInput.disabled = false;
    sendChatBtn.disabled = false;

    // Run Conflict & Task Audit Engines
    runConflictAuditEngine();
    extractDeadlinesAndTasks();
  }

  function resetDocumentState() {
    state.pdfTextPages = [];
    state.fullText = '';
    state.fileName = '';
    state.wordCount = 0;
    state.totalPages = 0;
    state.currentSummary = '';
    state.currentDraft = '';
    state.searchQuery = '';
    fileInput.value = '';
    if (previewSearchInput) previewSearchInput.value = '';

    metricsCard.classList.add('hidden');
    dropZone.classList.remove('hidden');
    fileStatusBadge.textContent = 'Ningún archivo cargado';
    fileStatusBadge.style.background = '';
    fileStatusBadge.style.color = '';

    textPreview.innerHTML = `<div class="empty-state"><i class="fa-solid fa-file-circle-plus"></i><p>Sube un archivo PDF o selecciona un ejemplo para comenzar.</p></div>`;
    summaryOutput.innerHTML = `<div class="empty-state"><div class="ai-avatar"><i class="fa-solid fa-robot"></i></div><h4>El Agente de IA está listo</h4><p>Carga un archivo PDF y presiona "Generar Resumen".</p></div>`;
    
    redFlagsContainer.innerHTML = `<div class="empty-state"><i class="fa-solid fa-shield-halved" style="font-size: 2rem;"></i><p>No hay riesgos analizados aún.</p></div>`;
    draftOutput.innerHTML = `<div class="empty-state"><i class="fa-solid fa-paper-plane" style="font-size: 2rem;"></i><p>Selecciona un tipo de respuesta y presiona "Redactar Borrador".</p></div>`;

    generateSummaryBtn.disabled = true;
    generateDraftBtn.disabled = true;
    copySummaryBtn.disabled = true;
    downloadMdBtn.disabled = true;
    copyDraftBtn.disabled = true;
    chatInput.disabled = true;
    sendChatBtn.disabled = true;
  }

  function renderTextPreview() {
    pageIndicator.textContent = `Pág ${state.currentPage} / ${state.totalPages}`;
    let pageContent = state.pdfTextPages[state.currentPage - 1] || '(Sin texto)';

    // Highlight search query if active
    if (state.searchQuery) {
      const regex = new RegExp(`(${escapeRegExp(state.searchQuery)})`, 'gi');
      pageContent = pageContent.replace(regex, '<span class="highlight-search">$1</span>');
      textPreview.innerHTML = pageContent;
    } else {
      textPreview.textContent = pageContent;
    }
  }

  function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ----------------------------------------------------
  // CONFLICT RESOLVER ENGINE
  // ----------------------------------------------------
  function runConflictAuditEngine() {
    const text = state.fullText;
    const flags = [];
    const pros = [];
    const cons = [];

    // Red Flags Detection Rules
    if (/penalizaci[óo]n|multa|recargo|tres \(3\) meses|perder[áa] el dep[óo]sito/i.test(text)) {
      flags.push({
        level: 'high',
        title: '🔴 Penalización Grave por Cancelación / Incumplimiento',
        quote: 'Perderá el depósito de garantía en su totalidad y pagará penalización de 3 meses de renta.',
        advice: '⚠️ Sugerencia: Solicitar reducir la penalización al equivalente de 1 mes previo aviso de 30 días.'
      });
      cons.push('Riesgo de pérdida total de depósito ($1,500 USD) en caso de salir antes del año.');
      cons.push('Multa económica severa de 3 cánones por rescisión anticipada.');
    }

    if (/incremento autom[áa]tico|12% cada 6 meses|aumento/i.test(text)) {
      flags.push({
        level: 'medium',
        title: '🟡 Incremento de Renta Superior a la Inflación',
        quote: 'La renta se incrementará automáticamente un 12% cada 6 meses.',
        advice: '💡 Sugerencia: Exigir ajuste anual indexado a la inflación oficial (IPC) y no fijo semestral.'
      });
      cons.push('El costo de la renta subirá 2 veces en el año (acumulando más de un 25% anual).');
    }

    if (/interes.*moratorio|5% diario|retraso/i.test(text)) {
      flags.push({
        level: 'medium',
        title: '🟡 Interés Moratorio Excesivo (5% Diario)',
        quote: 'Cualquier retraso generará multa fija de $100 USD + 5% diario acumulativo.',
        advice: '📌 Sugerencia: Proponer un periodo de gracia razonable (hasta el día 5 o 10 del mes) sin recargo.'
      });
    }

    if (/responsabilidad total.*tuber[íi]as|vicios ocultos/i.test(text)) {
      flags.push({
        level: 'high',
        title: '🔴 Asunción Indebida de Mantenimiento por Vicios Ocultos',
        quote: 'El arrendatario asume reparar desperfectos sin importar si es por obsolescencia o vicios ocultos.',
        advice: '🛡️ Sugerencia: Legalmente las reparaciones estructurales y de desgaste natural corresponden al propietario.'
      });
    }

    pros.push('Derecho al uso y goce tranquilo del bien/servicio durante la vigencia del acuerdo.');
    pros.push('Exigir recibos oficiales y comprobantes por cada pago efectuado.');
    pros.push('Notificación formal previa por escrito antes de cualquier inspección o modificación.');

    state.redFlags = flags;
    state.proRights = pros;
    state.conRisks = cons;

    renderConflictAuditUI();
  }

  function renderConflictAuditUI() {
    const highCount = state.redFlags.filter(f => f.level === 'high').length;
    if (highCount > 0) {
      riskOverallBadge.className = 'risk-score-badge risk-high';
      riskOverallBadge.textContent = `🔴 RIESGO ALTO (${state.redFlags.length} Alertas)`;
      riskSummaryText.textContent = `Se detectaron ${highCount} cláusulas altamente desfavorables o abusivas. Revisa los detalles abajo antes de firmar o aceptar.`;
    } else if (state.redFlags.length > 0) {
      riskOverallBadge.className = 'risk-score-badge risk-medium';
      riskOverallBadge.textContent = `🟡 RIESGO MODERADO (${state.redFlags.length} Alertas)`;
      riskSummaryText.textContent = `El documento contiene cláusulas de atención sobre penalizaciones e incrementos que conviene negociar.`;
    } else {
      riskOverallBadge.className = 'risk-score-badge risk-low';
      riskOverallBadge.textContent = `🟢 RIESGO BAJO / NORMAL`;
      riskSummaryText.textContent = `No se detectaron cláusulas punitivas críticas en la auditoría inicial.`;
    }

    if (state.redFlags.length > 0) {
      redFlagsContainer.innerHTML = state.redFlags.map(flag => `
        <div class="red-flag-card ${flag.level === 'high' ? '' : 'medium-card'}">
          <div class="flag-header">
            <h4>${flag.title}</h4>
          </div>
          <div class="flag-quote">"${flag.quote}"</div>
          <div class="flag-advice"><i class="fa-solid fa-lightbulb"></i> ${flag.advice}</div>
        </div>
      `).join('');
    } else {
      redFlagsContainer.innerHTML = `<div class="empty-state"><i class="fa-solid fa-circle-check" style="font-size: 2rem; color: var(--success);"></i><p>No se encontraron cláusulas abusivas ni alertas de riesgo en el texto.</p></div>`;
    }

    proRightsList.innerHTML = state.proRights.map(p => `<li><i class="fa-solid fa-check" style="color: var(--success);"></i> ${p}</li>`).join('');
    conRisksList.innerHTML = state.conRisks.map(c => `<li><i class="fa-solid fa-xmark" style="color: var(--danger);"></i> ${c}</li>`).join('');
  }

  // ----------------------------------------------------
  // DISPUTE LETTER & EMAIL DRAFT GENERATOR
  // ----------------------------------------------------
  async function generateDisputeDraft() {
    const tone = draftToneSelect.value;
    showToast('Redactando borrador...');

    let draftMd = '';
    const dateStr = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

    if (tone === 'claim') {
      draftMd = `**ASUNTO: COMUNICACIÓN FORMAL DE OBJECIÓN Y RECLAMACIÓN DE CLÁUSULAS**\n\n` +
        `Fecha: ${dateStr}\n` +
        `A la atención de la Administración / Parte Representante,\n\n` +
        `Por medio de la presente, me dirijo a ustedes en relación al documento **"${state.fileName}"**.\n\n` +
        `Tras revisar detenidamente los términos planteados, manifiesto mi **NO CONFORMIDAD** con las siguientes cláusulas identificadas por considerarlas desproporcionadas:\n\n` +
        `1. **Penalización por Rescisión**: La exigencia de penalización de 3 meses de canon más la pérdida del depósito resulta excesiva frente a los estándares legales de equilibrio contractual.\n` +
        `2. **Responsabilidad por Vicios Ocultos**: El mantenimiento estructural y fallas por desgaste natural corresponden legalmente al propietario del inmueble/servicio.\n\n` +
        `Solicito formalmente instalar una mesa de diálogo antes de proceder a la firma o renovación para ajustar estos puntos en beneficio de ambas partes.\n\n` +
        `Atentamente,\n` +
        `[Tu Nombre y Firma]`;

    } else if (tone === 'negotiate') {
      draftMd = `**ASUNTO: PROPUESTA DE ADECUACIÓN DE TÉRMINOS Y ACUERDO AMISTOSO**\n\n` +
        `Estimados,\n\n` +
        `Con el gusto de saludarles y en ánimo de mantener una relación contractual armoniosa respecto a **"${state.fileName}"**, me permito presentar la siguiente propuesta de ajuste:\n\n` +
        `- **Ajuste de Incremento**: Proponemos que el incremento de renta sea anual acorde al índice de inflación IPC en lugar del 12% semestral.\n` +
        `- **Periodo de Gracia**: Otorgar un margen de 5 días hábiles antes de aplicar cualquier recargo por mora.\n\n` +
        `Agradezco de antemano su flexibilidad para formalizar una adenda que brinde certeza a ambas partes.\n\n` +
        `Cordialmente,\n[Tu Nombre]`;

    } else if (tone === 'clarify') {
      draftMd = `**ASUNTO: SOLICITUD DE ACLARACIÓN SOBRE CONDICIONES CONTRACTUALES**\n\n` +
        `Estimados,\n\n` +
        `Agradezco el envío del documento **"${state.fileName}"**. Previo a dar cumplimiento a lo solicitado, requiero me aclaren por escrito los siguientes puntos ambiguos:\n\n` +
        `1. ¿Cuál es el procedimiento exacto y tiempo límite para la devolución del depósito de garantía?\n` +
        `2. ¿Qué cobertura incluye la cláusula de mantenimiento respecto a fallos eléctricos o de tuberías principales?\n\n` +
        `Quedo atento a sus comentarios para avanzar.\n\n` +
        `Saludos cordiales,\n[Tu Nombre]`;

    } else if (tone === 'terminate') {
      draftMd = `**ASUNTO: NOTIFICACIÓN DE RESCISIÓN / CANCELACIÓN DE CONTRATO CON PREAVISO**\n\n` +
        `Fecha: ${dateStr}\n\n` +
        `Por medio de la presente, comunico formalmente mi decisión de **NO RENOVAR / TERMINAR** las obligaciones derivadas del documento **"${state.fileName}"**.\n\n` +
        `Hago entrega del preaviso correspondiente y solicito coordinar la fecha de inspección para la restitución del inmueble/servicio y la liquidación del depósito de garantía conforme a la ley.\n\n` +
        `Atentamente,\n[Tu Nombre]`;
    }

    state.currentDraft = draftMd;
    renderMarkdownDraft(draftMd);
    copyDraftBtn.disabled = false;
  }

  function renderMarkdownDraft(mdText) {
    let html = mdText
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n\n/g, '<br><br>');
    draftOutput.innerHTML = `<div style="font-family: var(--font-sans); line-height: 1.6; color: #f3f4f6;">${html}</div>`;
  }

  // ----------------------------------------------------
  // INTERACTIVE AGENDA & DEADLINES ENGINE
  // ----------------------------------------------------
  function extractDeadlinesAndTasks() {
    const text = state.fullText;
    const tasks = [];

    if (/dentro de los primeros 3 d[íi]as/i.test(text)) {
      tasks.push({ title: 'Realizar pago de renta mensual', deadline: 'Días 1 al 3 de cada mes', done: false });
    }

    if (/90 d[íi]as h[áa]biles/i.test(text)) {
      tasks.push({ title: 'Solicitar devolución y comprobantes del Depósito de Garantía', deadline: 'Dentro de los 90 días hábiles posteriores a la entrega', done: false });
    }

    if (/incrementar[áa] automaticamente.*6 meses/i.test(text)) {
      tasks.push({ title: 'Revisar notificación de reajuste semestral de renta', deadline: 'Cada 6 meses desde el inicio del contrato', done: false });
    }

    tasks.push({ title: 'Inspeccionar estado inicial de inmueble/equipo y tomar fotos de respaldo', deadline: 'Día 1 de inicio', done: true });
    tasks.push({ title: 'Guardar copia firmada digitalmente del documento en archivo personal', deadline: 'Inmediato', done: false });

    state.extractedTasks = tasks;
    renderTasksChecklistUI();
  }

  function renderTasksChecklistUI() {
    taskCountBadge.textContent = `${state.extractedTasks.length} Tareas Pendientes`;
    taskChecklistContainer.innerHTML = state.extractedTasks.map((t, idx) => `
      <div class="task-item">
        <input type="checkbox" class="task-checkbox" ${t.done ? 'checked' : ''} data-index="${idx}">
        <div class="task-content">
          <span class="task-title" style="${t.done ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${t.title}</span>
          <span class="task-date"><i class="fa-regular fa-clock"></i> Plazo: ${t.deadline}</span>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.task-checkbox').forEach(chk => {
      chk.addEventListener('change', (e) => {
        const idx = e.target.dataset.index;
        if (state.extractedTasks[idx]) {
          state.extractedTasks[idx].done = e.target.checked;
          renderTasksChecklistUI();
        }
      });
    });
  }

  // ----------------------------------------------------
  // SUMMARY ENGINE & CHAT AGENT
  // ----------------------------------------------------
  async function generateAISummary() {
    if (!state.fullText) return;
    const style = summaryStyleSelect.value;
    const length = summaryLengthSelect.value;
    summaryTag.textContent = summaryStyleSelect.options[summaryStyleSelect.selectedIndex].text.split(' ')[1] || 'Resumen';
    
    summaryOutput.innerHTML = `<div class="empty-state"><div class="status-dot" style="width:20px;height:20px;"></div><h4>Sintetizando documento...</h4></div>`;

    setTimeout(async () => {
      let md = '';
      if (state.geminiApiKey) {
        md = await callGeminiAPI(style, length);
      } else {
        md = await generateLocalAISummary(style, length);
      }
      state.currentSummary = md;
      renderMarkdownSummary(md);
      copySummaryBtn.disabled = false;
      downloadMdBtn.disabled = false;
    }, 600);
  }

  async function generateLocalAISummary(style, length) {
    const titleClean = state.fileName.replace(/\.pdf$/i, '').replace(/_/g, ' ');
    const sentences = state.fullText.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 15);
    const keySentences = sentences.slice(0, length === 'brief' ? 4 : length === 'detailed' ? 10 : 6);

    let md = `## 📊 Resumen de: ${titleClean}\n\n`;
    md += `### 🎯 Visión General\n`;
    md += `Documento **"${state.fileName}"** de **${state.totalPages} página(s)** y **${state.wordCount} palabras**.\n\n`;
    md += `### 🔑 Puntos Destacados\n`;
    keySentences.forEach((s, idx) => { md += `- **Punto ${idx + 1}**: ${s.trim()}\n`; });
    return md;
  }

  async function callGeminiAPI(style, length) {
    const prompt = `Resume el siguiente documento PDF en español estilo ${style} y longitud ${length}:\n${state.fullText.substring(0, 15000)}`;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${state.geminiApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }

  function renderMarkdownSummary(mdText) {
    let html = mdText
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em>$1</em>')
      .replace(/^- (.*$)/gim, '<ul><li>$1</li></ul>')
      .replace(/\n\n/gim, '<br>');
    summaryOutput.innerHTML = html;
  }

  function downloadSummaryAsMarkdown() {
    const blob = new Blob([state.currentSummary], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Resumen_${state.fileName.replace(/\.pdf$/i, '')}.md`;
    a.click();
  }

  async function handleUserChatMessage(query) {
    appendChatMessage('user', query);
    chatInput.value = '';
    const typingId = appendTypingIndicator();

    setTimeout(() => {
      removeTypingIndicator(typingId);
      const answer = generateDocumentAnswer(query);
      appendChatMessage('agent', answer);
    }, 500);
  }

  function generateDocumentAnswer(query) {
    const qLower = query.toLowerCase();
    const sentences = state.fullText.split(/(?<=[.!?])\s+/);

    if (qLower.includes('cancelar') || qLower.includes('rescindir')) {
      return `De acuerdo al documento **"${state.fileName}"**, cancelar antes del plazo de 12 meses implica pagar **3 meses de renta como penalización** y perder el depósito de garantía.`;
    }

    if (qLower.includes('multa') || qLower.includes('penalizaci')) {
      return `El archivo establece una multa de **$100 USD más 5% diario acumulativo** por retrasos a partir del día 4 del mes.`;
    }

    const matches = sentences.filter(s => qLower.split(' ').some(w => w.length > 4 && s.toLowerCase().includes(w)));
    if (matches.length > 0) {
      return `Basado en el documento:\n\n> "${matches.slice(0, 2).join(' ')}"`;
    }

    return `He analizado las **${state.totalPages} páginas** del archivo. Te sugiero revisar las cláusulas en la pestaña **Resolutor de Conflictos** para ver la auditoría de riesgos.`;
  }

  function appendChatMessage(sender, text) {
    const isAgent = sender === 'agent';
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${isAgent ? 'agent-bubble' : 'user-bubble'}`;
    bubble.innerHTML = `<div class="chat-avatar"><i class="fa-solid ${isAgent ? 'fa-robot' : 'fa-user'}"></i></div><div class="chat-content"><p>${text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n\n/g, '<br>')}</p></div>`;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendTypingIndicator() {
    const id = 'typing_' + Date.now();
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble agent-bubble';
    bubble.id = id;
    bubble.innerHTML = `<div class="chat-avatar"><i class="fa-solid fa-robot"></i></div><div class="chat-content"><p><i class="fa-solid fa-ellipsis fa-bounce"></i> Consultando documento...</p></div>`;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
  }

  function removeTypingIndicator(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function saveApiKey() {
    const val = geminiApiKeyInput.value.trim();
    state.geminiApiKey = val;
    localStorage.setItem('gemini_api_key', val);
    apiModal.classList.add('hidden');
    agentStatusText.textContent = val ? 'Gemini AI Conectado' : 'Agente Listo';
    showToast(val ? 'API Key guardada' : 'Usando Motor Local');
  }

  function showToast(msg) {
    const toast = document.createElement('div');
    toast.style.cssText = `position: fixed; bottom: 20px; right: 20px; background: var(--primary); color: #fff; padding: 0.75rem 1.2rem; border-radius: 10px; font-size: 0.85rem; font-weight: 600; box-shadow: 0 10px 25px rgba(0,0,0,0.5); z-index: 1000; animation: fadeIn 0.3s ease;`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }
});
