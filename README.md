# Sistema de Información Geográfica (SIG) - Programa Electricidad (PEVD)

Este es un sistema de información geográfica web interactivo desarrollado con Leaflet.js para visualizar y analizar datos del sistema eléctrico. La aplicación permite visualizar diferentes capas de información, realizar búsquedas, medir distancias y áreas, y obtener información detallada sobre las características del mapa.

## Características Principales

- 🗺️ Visualización de mapas con múltiples capas base (OpenStreetMap, Satélite, Modo Oscuro)
- 🔍 Búsqueda de ubicaciones
- 📏 Herramientas de medición de distancias y áreas
- 📊 Visualización de datos GeoJSON con estilos personalizados
- 📱 Diseño responsivo que funciona en dispositivos móviles y de escritorio
- 📝 Panel lateral colapsable para mejor usabilidad
- 📊 Estadísticas y análisis de datos
- 🖨️ Función de impresión del mapa

## Tecnologías Utilizadas

- [Leaflet.js](https://leafletjs.com/) - Biblioteca de mapas interactivos
- [Font Awesome](https://fontawesome.com/) - Iconos
- [Leaflet.draw](https://github.com/Leaflet/Leaflet.draw) - Herramientas de dibujo en el mapa
- [Leaflet.Measure](https://github.com/ljagis/leaflet-measure) - Herramientas de medición
- [JavaScript](https://developer.mozilla.org/es/docs/Web/JavaScript) - Lenguaje de programación
- [HTML5](https://developer.mozilla.org/es/docs/Web/HTML) - Estructura de la aplicación
- [CSS3](https://developer.mozilla.org/es/docs/Web/CSS) - Estilos y diseño responsivo

## Estructura del Proyecto

```
web_leaflet/
├── index.html      # Página principal de la aplicación
├── main.js         # Lógica principal de la aplicación
├── estilos.css     # Estilos personalizados
└── Mapa.json       # Datos GeoJSON del sistema eléctrico
```

## Cómo Usar

1. **Inicio Rápido**
   - Abre el archivo `index.html` en tu navegador web
   - Explora el mapa utilizando los controles de zoom y desplazamiento

2. **Controles del Mapa**
   - Usa los botones + y - para hacer zoom
   - Haz clic y arrastra para mover el mapa
   - Usa el botón de capas (esquina superior derecha) para cambiar el mapa base

3. **Herramientas**
   - **Búsqueda**: Busca ubicaciones específicas
   - **Medir**: Mide distancias y áreas en el mapa
   - **Imprimir**: Genera una versión para imprimir del mapa actual
   - **Pantalla Completa**: Activa el modo pantalla completa

4. **Capas**
   - Activa/desactiva diferentes capas desde el panel lateral
   - Haz clic en los elementos del mapa para ver información detallada

## Personalización

### Añadir Nuevas Capas

1. Prepara tu archivo GeoJSON con los datos que deseas visualizar
2. Carga el archivo en la función `loadGeoJSONLayer()` en `main.js`
3. Personaliza los estilos en la función `getFeatureColor()` según tus necesidades

### Modificar Estilos

Los estilos de la aplicación pueden personalizarse editando el archivo `estilos.css`. Los colores, fuentes y disposición pueden ajustarse según sea necesario.

## Requisitos del Sistema

- Navegador web moderno (Chrome, Firefox, Safari, Edge)
- Conexión a Internet (para cargar las bibliotecas de mapas)

## Licencia

Este proyecto está bajo la Licencia MIT. Consulta el archivo [LICENSE](LICENSE) para más información.

## Autor

[Tu Nombre o Organización]

## Agradecimientos

- A los contribuyentes de Leaflet.js y las bibliotecas relacionadas
- A la comunidad de código abierto por sus valiosas contribuciones
