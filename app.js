// 1. CONFIGURACIÓN DEL LIENZO SVG
const svg = d3.select("#lienzo-grafo");
const ancho = 800;
const alto = 450;

// Diccionario de colores según el grupo químico del nodo
const coloresGrupo = {
  "Carbono": "#2563eb",   // Azul
  "Nitrogeno": "#0d9488", // Verde azulado
  "Oxigeno": "#f59e0b"    // Naranja
};

// 2. LEER EL ARCHIVO JSON GENERADO POR PYTHON
d3.json("datos_grafo.json").then(datos => {
  
  // Mostramos los metadatos enviados desde Python en el HTML
  document.getElementById("info-modelo").innerText = 
    `Modelo: ${datos.metadatos.modelo} | Resultado Global: ${datos.metadatos.toxicidad_predicha}`;

  // Creamos grupos SVG separados para que los nodos siempre queden ENCIMA de las líneas
  const grupoEnlaces = svg.append("g").attr("class", "enlaces");
  const grupoNodos = svg.append("g").attr("class", "nodos");

  // 3. MOTOR DE FÍSICA (Force Simulation de D3)
  // Posiciona automáticamente los nodos en el espacio 2D
  const simulacion = d3.forceSimulation()
    .force("link", d3.forceLink().id(d => d.id).distance(120)) // Longitud de enlaces
    .force("charge", d3.forceManyBody().strength(-400))       // Repulsión entre nodos
    .force("center", d3.forceCenter(ancho / 2, alto / 2));    // Centrar en el SVG

  // 4. FUNCIÓN QUE DIBUJA Y ACTUALIZA SEGÚN EL PASO DE EVOLUCIÓN
  function actualizarGrafo(pasoMaximo) {
    // Filtramos nodos y enlaces que existen hasta el paso seleccionado
    const nodosFiltrados = datos.nodes.filter(n => n.paso <= pasoMaximo);
    const enlacesFiltrados = datos.links.filter(e => e.paso <= pasoMaximo);

    // A) DIBUJAR ENLACES (Líneas)
    const lineas = grupoEnlaces.selectAll("line")
      .data(enlacesFiltrados, d => `${d.source.id || d.source}-${d.target.id || d.target}`)
      .join("line")
      .attr("class", d => d.tipo === "prediccion" ? "enlace-prediccion" : "enlace-real");

    // B) DIBUJAR NODOS (Círculos + Texto)
    const nodos = grupoNodos.selectAll("g.nodo")
      .data(nodosFiltrados, d => d.id)
      .join(enter => {
        const g = enter.append("g").attr("class", "nodo");
        
        // Círculo del átomo/nodo
        g.append("circle")
          .attr("r", 18)
          .attr("fill", d => coloresGrupo[d.grupo] || "#64748b")
          .attr("stroke", "#fff")
          .attr("stroke-width", 2);

        // Texto con el ID
        g.append("text")
          .attr("class", "etiqueta-nodo")
          .attr("dy", 4)
          .attr("text-anchor", "middle")
          .text(d => d.id);

        return g;
      });

    // Permitir arrastrar nodos con el ratón
    nodos.call(d3.drag()
      .on("start", (event, d) => {
        if (!event.active) simulacion.alphaTarget(0.3).restart();
        d.fx = d.x; d.fy = d.y;
      })
      .on("drag", (event, d) => { d.fx = event.x; d.fy = event.y; })
      .on("end", (event, d) => {
        if (!event.active) simulacion.alphaTarget(0);
        d.fx = null; d.fy = null;
      })
    );

    // Reiniciar física con los elementos filtrados
    simulacion.nodes(nodosFiltrados);
    simulacion.force("link").links(enlacesFiltrados);
    simulacion.alpha(1).restart();

    // En cada "tick" (fotograma), actualizar coordenadas x, y en el SVG
    simulacion.on("tick", () => {
      lineas
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);

      nodos
        .attr("transform", d => `translate(${d.x}, ${d.y})`);
    });
  }

  // Dibujar estado inicial (Paso 3: todo visible)
  actualizarGrafo(3);

  // 5. CONECTAR EL SLIDER HTML CON JAVASCRIPT
  const slider = document.getElementById("slider-paso");
  const textoPaso = document.getElementById("texto-paso");
  const etiquetasPasos = {
    "1": "Paso 1: Grafo Inicial (Histórico)",
    "2": "Paso 2: Crecimiento de la Red",
    "3": "Paso 3: Predicción de Nuevos Enlaces (IA)"
  };

  slider.addEventListener("input", (evento) => {
    const pasoSeleccionado = parseInt(evento.target.value);
    textoPaso.innerText = etiquetasPasos[pasoSeleccionado];
    actualizarGrafo(pasoSeleccionado);
  });

}).catch(error => {
  console.error("Error cargando el JSON:", error);
});