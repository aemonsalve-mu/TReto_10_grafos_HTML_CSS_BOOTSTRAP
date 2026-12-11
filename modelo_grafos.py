import json
import networkx as nx

# 1. CREAR EL GRAFO BASE (Estado inicial / Paso 1 de evolución)
G = nx.Graph()

# Añadimos nodos con atributos (ej. átomos o entidades con su carga/propiedad)
nodos = [
    {"id": "C1", "grupo": "Carbono", "propiedad": 0.2, "paso": 1},
    {"id": "C2", "grupo": "Carbono", "propiedad": 0.4, "paso": 1},
    {"id": "N1", "grupo": "Nitrogeno", "propiedad": 0.8, "paso": 1},
    {"id": "O1", "grupo": "Oxigeno", "propiedad": 0.9, "paso": 2}, # Aparece en paso 2
    {"id": "C3", "grupo": "Carbono", "propiedad": 0.5, "paso": 2}  # Aparece en paso 2
]

for n in nodos:
    G.add_node(n["id"], **n)

# Añadimos enlaces reales conocidos (evolución histórica)
enlaces_reales = [
    {"source": "C1", "target": "C2", "tipo": "real", "paso": 1, "probabilidad": 1.0},
    {"source": "C2", "target": "N1", "tipo": "real", "paso": 1, "probabilidad": 1.0},
    {"source": "N1", "target": "O1", "tipo": "real", "paso": 2, "probabilidad": 1.0},
    {"source": "C2", "target": "C3", "tipo": "real", "paso": 2, "probabilidad": 1.0}
]

for e in enlaces_reales:
    G.add_edge(e["source"], e["target"], **e)

# 2. MODELO DE PREDICCIÓN DE ENLACES (Link Prediction)
# Usamos el algoritmo de Adamic-Adar (o aquí iría tu modelo PyTorch Geometric / RDKit)
predicciones = nx.adamic_adar_index(G, [("C1", "N1"), ("C3", "O1"), ("C1", "O1")])

enlaces_predichos = []
for u, v, score in predicciones:
    if score > 0:  # Si el modelo predice una conexión probable
        enlaces_predichos.append({
            "source": u,
            "target": v,
            "tipo": "prediccion", # Etiqueta clave para que JS lo pinte distinto
            "paso": 3,            # Paso 3 = Futuro / Predicción
            "probabilidad": round(min(score / 2.0, 0.99), 2) # Normalizamos entre 0 y 1
        })

# 3. EXPORTAR TODO A UN ARCHIVO JSON PARA JAVASCRIPT
datos_exportar = {
    "metadatos": {
        "modelo": "ProtoGraph-Predictor v1.0",
        "toxicidad_predicha": "Baja (0.18)"
    },
    "nodes": nodos,
    "links": enlaces_reales + enlaces_predichos
}

with open("datos_grafo.json", "w", encoding="utf-8") as f:
    json.dump(datos_exportar, f, indent=2, ensure_ascii=False)

print("¡Archivo 'datos_grafo.json' generado con éxito!")