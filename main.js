// Variables globales
let map;
let measureControl = null;
let measureTool = null;
let baseLayers = {};
let overlayLayers = {};
let activeLayers = [];
let geoJsonLayer = null;

// Inicialización del mapa
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar el mapa centrado en Bolivia
    map = L.map('map', {
        center: [-16.5, -64.7],
        zoom: 5,
        zoomControl: false
    });

    // Configurar capas base
    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors'
    });

    const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles © Esri'
    });

    const darkLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors © CartoDB'
    });

    // Añadir capa base por defecto
    baseLayers = {
        'OpenStreetMap': osmLayer.addTo(map),
        'Satélite': satelliteLayer,
        'Oscuro': darkLayer
    };

    // Cargar capa GeoJSON
    loadGeoJSONLayer();

    // Inicializar controles
    initMapControls();
    initUIEvents();
    updateCoordinates();
    
    // Configurar el control de capas
    L.control.layers(baseLayers, overlayLayers, {
        collapsed: false,
        position: 'topright'
    }).addTo(map);
});

// Cargar capa GeoJSON
function loadGeoJSONLayer() {
    fetch("Mapa.json")
        .then(r => r.json())
        .then(data => {
            // Eliminar capa anterior si existe
            if (geoJsonLayer) {
                map.removeLayer(geoJsonLayer);
            }

            // Calcular estadísticas iniciales
            calculateStatistics(data);

            // Crear capa GeoJSON con estilo personalizado
            geoJsonLayer = L.geoJSON(data, {
                style: function(feature) {
                    return {
                        color: getFeatureColor(feature),
                        weight: 2,
                        opacity: 1,
                        fillOpacity: 0.2
                    };
                },
                onEachFeature: onEachFeature
            }).addTo(map);

            // Ajustar el zoom a los límites de la capa
            map.fitBounds(geoJsonLayer.getBounds());

            // Agregar capa a la lista de capas superpuestas
            overlayLayers['Infraestructura Eléctrica'] = geoJsonLayer;
            addLayerToUI('Infraestructura Eléctrica', 'bolt', true);
        })
        .catch(error => {
            console.error('Error al cargar el archivo GeoJSON:', error);
            showNotification('Error al cargar los datos del mapa', 'error');
        });
}

// Estilo para las características según sus propiedades
function getFeatureColor(feature) {
    // Personaliza los colores según las propiedades de tus características
    if (feature.properties && feature.properties.type) {
        switch(feature.properties.type.toLowerCase()) {
            case 'subestacion':
                return '#ffeb3b'; // Amarillo
            case 'linea':
                return '#ff5722'; // Naranja
            case 'generador':
                return '#4caf50'; // Verde
            default:
                return '#2196f3'; // Azul por defecto
        }
    }
    return '#2196f3'; // Azul por defecto
}

// Función para manejar eventos en cada característica
function onEachFeature(feature, layer) {
    if (feature.properties) {
        const popupContent = createPopupContent(feature);
        layer.bindPopup(popupContent);
        
        // Resaltar al pasar el mouse
        layer.on({
            mouseover: highlightFeature,
            mouseout: resetHighlight,
            click: zoomToFeature
        });
    }
}

// Crear contenido del popup
function createPopupContent(feature) {
    let content = '<div class="popup-content">';
    
    if (feature.properties) {
        // Título del popup
        const title = feature.properties.name || feature.properties.id || 'Elemento';
        content += `<h3>${title}</h3><div class="popup-details">`;
        
        // Propiedades
        for (const [key, value] of Object.entries(feature.properties)) {
            if (value && typeof value !== 'object') {
                content += `<p><strong>${formatPropertyName(key)}:</strong> ${value}</p>`;
            }
        }
        
        content += '</div>';
    }
    
    content += '</div>';
    return content;
}

// Formatear nombres de propiedades para mostrarlos mejor
function formatPropertyName(name) {
    return name
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .replace(/_/g, ' ');
}

// Resaltar característica al pasar el mouse
function highlightFeature(e) {
    const layer = e.target;
    layer.setStyle({
        weight: 4,
        opacity: 1,
        color: '#ffeb3b',
        fillOpacity: 0.3
    });
    
    if (!L.Browser.ie && !L.Browser.edge) {
        layer.bringToFront();
    }
    
    updateFeatureInfo(layer.feature);
}

// Restablecer resaltado
function resetHighlight(e) {
    if (geoJsonLayer) {
        geoJsonLayer.resetStyle(e.target);
    }
    document.getElementById('featureInfo').innerHTML = '<p>Haz clic en un elemento del mapa para ver sus detalles.</p>';
}

// Zoom a la característica
function zoomToFeature(e) {
    map.fitBounds(e.target.getBounds().pad(0.1));
}

// Actualizar información de la característica en el panel lateral
function updateFeatureInfo(feature) {
    const infoDiv = document.getElementById('featureInfo');
    
    if (!feature || !feature.properties) {
        infoDiv.innerHTML = '<p>No hay información disponible para este elemento.</p>';
        return;
    }
    
    let content = '<div class="feature-details">';
    
    // Propiedades principales
    const mainProperties = ['name', 'id', 'type', 'voltage', 'status'];
    let hasMainProperties = false;
    
    mainProperties.forEach(prop => {
        if (feature.properties[prop]) {
            content += `<p><strong>${formatPropertyName(prop)}:</strong> ${feature.properties[prop]}</p>`;
            hasMainProperties = true;
        }
    });
    
    if (!hasMainProperties) {
        // Si no hay propiedades principales, mostrar las primeras 5 propiedades
        let count = 0;
        for (const [key, value] of Object.entries(feature.properties)) {
            if (value && typeof value !== 'object' && count < 5) {
                content += `<p><strong>${formatPropertyName(key)}:</strong> ${value}</p>`;
                count++;
            }
        }
    }
    
    // Botón para ver todos los detalles
    content += '<button id="viewAllDetails" class="btn-details">Ver todos los detalles</button>';
    content += '</div>';
    
    infoDiv.innerHTML = content;
    
    // Agregar evento al botón
    document.getElementById('viewAllDetails')?.addEventListener('click', () => {
        showAllDetails(feature);
    });
}

// Mostrar todos los detalles de una característica en un modal
function showAllDetails(feature) {
    let content = '<div class="modal-content">';
    content += '<div class="modal-header">';
    content += '<h3>Detalles completos</h3>';
    content += '<button class="close-modal">&times;</button>';
    content += '</div><div class="modal-body">';
    
    // Mostrar todas las propiedades
    for (const [key, value] of Object.entries(feature.properties)) {
        if (value && typeof value !== 'object') {
            content += `<p><strong>${formatPropertyName(key)}:</strong> ${value}</p>`;
        }
    }
    
    content += '</div></div>';
    
    // Crear y mostrar el modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = content;
    document.body.appendChild(modal);
    
    // Cerrar modal al hacer clic en la X
    modal.querySelector('.close-modal').addEventListener('click', () => {
        document.body.removeChild(modal);
    });
    
    // Cerrar modal al hacer clic fuera del contenido
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    });
}

// Inicializar controles del mapa
function initMapControls() {
    // Control de zoom personalizado
    L.control.zoom({
        position: 'bottomright'
    }).addTo(map);
    
    // Control de escala
    L.control.scale({
        imperial: false,
        metric: true,
        position: 'bottomleft'
    }).addTo(map);
    
    // Inicializar control de ubicación
    L.control.locate({
        position: 'topleft',
        drawCircle: true,
        follow: true,
        setView: 'untilPan',
        keepCurrentZoomLevel: true,
        markerStyle: {
            weight: 1,
            opacity: 0.8,
            fillOpacity: 0.8
        },
        circleStyle: {
            weight: 1,
            clickable: false
        },
        icon: 'fa fa-location-arrow',
        metric: true,
        strings: {
            title: 'Mostrar mi ubicación',
            popup: 'Estás dentro de {distance} {unit} de este punto',
            outsideMapBoundsMsg: 'Parece que estás fuera de los límites del mapa'
        },
        locateOptions: {
            maxZoom: 16,
            watch: true,
            enableHighAccuracy: true,
            maximumAge: 10000,
            timeout: 10000
        }
    }).addTo(map);
}

// Inicializar eventos de la interfaz de usuario
function initUIEvents() {
    // Alternar panel lateral
    const toggleSidebarBtn = document.getElementById('toggleSidebar');
    if (toggleSidebarBtn) {
        toggleSidebarBtn.addEventListener('click', toggleSidebar);
    }
    
    // Controles de zoom
    const zoomInBtn = document.getElementById('zoomInBtn');
    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => {
            map.zoomIn();
        });
    }
    
    const zoomOutBtn = document.getElementById('zoomOutBtn');
    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => {
            map.zoomOut();
        });
    }
    
    // Botón de medición
    const measureBtn = document.getElementById('measureBtn');
    if (measureBtn) {
        measureBtn.addEventListener('click', toggleMeasure);
    }
    
    // Botón de ubicación
    document.getElementById('locateBtn').addEventListener('click', () => {
        map.locate({setView: true, maxZoom: 16});
    });
    
    // Botón de pantalla completa
    document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);
    
    // Botón de impresión
    document.getElementById('printBtn').addEventListener('click', printMap);
    
    // Botón de medición
    document.getElementById('measureBtn').addEventListener('click', toggleMeasure);
    
    // Búsqueda
    document.getElementById('searchBtn').addEventListener('click', searchLocation);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchLocation();
        }
    });
    
    // Evento de movimiento del ratón para mostrar coordenadas
    map.on('mousemove', updateCoordinates);
    
    // Evento de clic en el mapa para limpiar la selección
    map.on('click', function() {
        document.getElementById('featureInfo').innerHTML = 
            '<p>Haz clic en un elemento del mapa para ver sus detalles.</p>';
    });
}

// Alternar visibilidad del panel lateral
function toggleSidebar() {
    document.querySelector('.sidebar').classList.toggle('collapsed');
}

// Variables para el control de medición (ya declaradas al inicio)

// Alternar herramienta de medición
function toggleMeasure() {
    // Si ya existe el control, eliminarlo
    if (measureTool) {
        if (map.hasLayer(measureTool)) {
            map.removeLayer(measureTool);
        }
        measureTool = null;
        showNotification('Modo medición desactivado', 'info');
        return;
    }
    
    // Crear la herramienta de medición
    measureTool = new L.Draw.Polyline(map, {
        shapeOptions: {
            color: '#3bb2d0',
            weight: 3,
            opacity: 0.8,
            fill: false,
            dashArray: '10, 10'
        },
        showLength: true,
        metric: true,
        feet: false,
        nautic: false,
        zIndexOffset: 1000
    });
    
    // Iniciar la medición de distancia por defecto
    measureTool.enable();
    
    // Mostrar notificación con instrucciones
    showNotification('Haz clic en el mapa para comenzar a medir. Haz doble clic para terminar. Usa los botones de la barra de herramientas para cambiar entre medir distancias o áreas.', 'info');
    
    // Agregar botones para cambiar entre medir distancias y áreas
    if (!document.getElementById('measureControls')) {
        const measureControls = document.createElement('div');
        measureControls.id = 'measureControls';
        measureControls.className = 'measure-controls';
        measureControls.innerHTML = `
            <button id="measureDistance" class="measure-btn active" title="Medir distancia">
                <i class="fas fa-ruler"></i>
            </button>
            <button id="measureArea" class="measure-btn" title="Medir área">
                <i class="fas fa-draw-polygon"></i>
            </button>
            <button id="clearMeasurements" class="measure-btn" title="Limpiar mediciones">
                <i class="fas fa-trash"></i>
            </button>
        `;
        document.querySelector('.leaflet-top.leaflet-left').appendChild(measureControls);
        
        // Eventos para los botones de medición
        document.getElementById('measureDistance').addEventListener('click', function() {
            if (measureTool) {
                map.removeLayer(measureTool);
                measureTool = new L.Draw.Polyline(map, {
                    shapeOptions: {
                        color: '#3bb2d0',
                        weight: 3,
                        opacity: 0.8,
                        fill: false,
                        dashArray: '10, 10'
                    },
                    showLength: true,
                    metric: true,
                    feet: false,
                    nautic: false
                });
                measureTool.enable();
                updateMeasureButtons('distance');
            }
        });
        
        document.getElementById('measureArea').addEventListener('click', function() {
            if (measureTool) {
                map.removeLayer(measureTool);
                measureTool = new L.Draw.Polygon(map, {
                    shapeOptions: {
                        color: '#3bb2d0',
                        weight: 2,
                        opacity: 0.8,
                        fill: true,
                        fillColor: '#3bb2d0',
                        fillOpacity: 0.2,
                        dashArray: '10, 10'
                    },
                    showArea: true,
                    metric: true,
                    feet: false,
                    nautic: false
                });
                measureTool.enable();
                updateMeasureButtons('area');
            }
        });
        
        document.getElementById('clearMeasurements').addEventListener('click', function() {
            // Eliminar todas las capas de medición
            map.eachLayer(function(layer) {
                if (layer instanceof L.Polyline || layer instanceof L.Polygon) {
                    if (layer.options && layer.options.className === 'measurement') {
                        map.removeLayer(layer);
                    }
                }
            });
        });
    }
    
    // Actualizar el estado de los botones
    updateMeasureButtons('distance');
}

// Actualizar el estado de los botones de medición
function updateMeasureButtons(activeButton) {
    const distanceBtn = document.getElementById('measureDistance');
    const areaBtn = document.getElementById('measureArea');
    
    if (distanceBtn && areaBtn) {
        distanceBtn.classList.toggle('active', activeButton === 'distance');
        areaBtn.classList.toggle('active', activeButton === 'area');
    }
}

// Manejar eventos de dibujo
map.on('draw:created', function(e) {
    const layer = e.layer;
    const type = e.layerType;
    let measureText = '';
    
    if (type === 'polyline') {
        // Calcular distancia en kilómetros
        const distance = (L.GeometryUtil.length(layer) / 1000).toFixed(2);
        measureText = `Distancia: ${distance} km`;
        
        // Agregar etiqueta
        const latlngs = layer.getLatLngs();
        const midPoint = L.GeometryUtil.midPoint(latlngs[0], latlngs[1]);
        
        L.marker(midPoint, {
            icon: L.divIcon({
                className: 'measure-label',
                html: `<div>${measureText}</div>`,
                iconSize: [100, 20],
                iconAnchor: [50, 10]
            }),
            interactive: false
        }).addTo(map);
        
    } else if (type === 'polygon') {
        // Calcular área en hectáreas
        const area = (L.GeometryUtil.geodesicArea(layer.getLatLngs()[0]) / 10000).toFixed(2);
        measureText = `Área: ${area} ha`;
        
        // Agregar etiqueta en el centroide
        const center = L.GeometryUtil.centroid(layer.getLatLngs()[0]);
        
        L.marker(center, {
            icon: L.divIcon({
                className: 'measure-label',
                html: `<div>${measureText}</div>`,
                iconSize: [100, 20],
                iconAnchor: [50, 10]
            }),
            interactive: false
        }).addTo(map);
    }
    
    // Establecer clase para identificar las mediciones
    layer.options.className = 'measurement';
    
    // Agregar la capa al mapa
    map.addLayer(layer);
    
    // Mostrar notificación
    showNotification(measureText, 'info');
});

// Buscar ubicación
function searchLocation() {
    const query = document.getElementById('searchInput').value.trim();
    
    if (!query) {
        showNotification('Por favor ingresa una ubicación para buscar', 'warning');
        return;
    }
    
    // Usar Nominatim para geocodificación
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`)
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                const result = data[0];
                const lat = parseFloat(result.lat);
                const lon = parseFloat(result.lon);
                
                // Centrar el mapa en la ubicación encontrada
                map.setView([lat, lon], 14);
                
                // Agregar marcador
                L.marker([lat, lon], {
                    icon: L.divIcon({
                        className: 'search-marker',
                        html: '<i class="fas fa-map-marker-alt"></i>',
                        iconSize: [30, 30],
                        iconAnchor: [15, 30],
                        popupAnchor: [0, -30]
                    })
                })
                .addTo(map)
                .bindPopup(`<b>${result.display_name}</b>`)
                .openPopup();
                
                showNotification(`Ubicación encontrada: ${result.display_name}`, 'success');
            } else {
                showNotification('No se encontró la ubicación especificada', 'error');
            }
        })
        .catch(error => {
            console.error('Error en la búsqueda:', error);
            showNotification('Error al realizar la búsqueda', 'error');
        });
}

// Actualizar coordenadas en la interfaz
function updateCoordinates(e) {
    const coords = e ? e.latlng : map.getCenter();
    const lat = coords.lat.toFixed(6);
    const lng = coords.lng.toFixed(6);
    document.getElementById('mouseCoordinates').textContent = `Lat: ${lat}, Lng: ${lng}`;
}

// Alternar pantalla completa
function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            showNotification(`Error al intentar pantalla completa: ${err.message}`, 'error');
        });
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
}

// Imprimir el mapa
function printMap() {
    window.print();
}

// Agregar capa a la interfaz de usuario
function addLayerToUI(name, icon, active = false) {
    const layersList = document.getElementById('layersList');
    const layerItem = document.createElement('div');
    layerItem.className = `layer-item ${active ? 'active' : ''}`;
    layerItem.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${name}</span>
        <div class="layer-actions">
            <button class="layer-toggle ${active ? 'active' : ''}" title="${active ? 'Ocultar' : 'Mostrar'}">
                <i class="fas fa-${active ? 'eye' : 'eye-slash'}"></i>
            </button>
            <button class="layer-zoom" title="Zoom a la capa">
                <i class="fas fa-search-plus"></i>
            </button>
        </div>
    `;
    
    // Agregar eventos
    const toggleBtn = layerItem.querySelector('.layer-toggle');
    const zoomBtn = layerItem.querySelector('.layer-zoom');
    
    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleLayer(name, layerItem, toggleBtn);
    });
    
    zoomBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        zoomToLayer(name);
    });
    
    layersList.appendChild(layerItem);
}

// Alternar visibilidad de capa
function toggleLayer(name, element, button) {
    const isActive = button.classList.contains('active');
    
    if (overlayLayers[name]) {
        if (isActive) {
            map.removeLayer(overlayLayers[name]);
            button.classList.remove('active');
            button.innerHTML = '<i class="fas fa-eye-slash"></i>';
            button.title = 'Mostrar';
            element.classList.remove('active');
        } else {
            map.addLayer(overlayLayers[name]);
            button.classList.add('active');
            button.innerHTML = '<i class="fas fa-eye"></i>';
            button.title = 'Ocultar';
            element.classList.add('active');
        }
    }
}

// Zoom a la capa
function zoomToLayer(name) {
    if (overlayLayers[name]) {
        map.fitBounds(overlayLayers[name].getBounds());
    }
}

// Mostrar notificación
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Mostrar notificación
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Ocultar después de 5 segundos
    setTimeout(() => {
        notification.classList.remove('show');
        
        // Eliminar después de la animación
        setTimeout(() => {
            if (notification.parentNode) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Calcular estadísticas de los datos
function calculateStatistics(geoJsonData) {
    if (!geoJsonData || !geoJsonData.features) return;
    
    const stats = {
        totalElements: 0,
        subestaciones: 0,
        lineas: 0,
        longitudTotal: 0,
        departamentos: new Set(),
        tipos: {}
    };

    // Procesar cada característica
    geoJsonData.features.forEach(feature => {
        if (!feature || !feature.properties) return;
        
        stats.totalElements++;
        
        // Contar por tipo
        const tipo = feature.properties.tipo || feature.properties.TIPO || 'desconocido';
        stats.tipos[tipo] = (stats.tipos[tipo] || 0) + 1;
        
        // Contar subestaciones
        if (tipo.toLowerCase().includes('subestacion') || 
            (feature.properties.nombre && feature.properties.nombre.toLowerCase().includes('subestacion'))) {
            stats.subestaciones++;
        }
        
        // Contar líneas y calcular longitud si está disponible
        if (tipo.toLowerCase().includes('linea') || 
            (feature.properties.nombre && feature.properties.nombre.toLowerCase().includes('linea'))) {
            stats.lineas++;
            
            // Intentar obtener la longitud de la propiedad 'longitud' o calcularla para LineStrings
            if (feature.properties.longitud) {
                stats.longitudTotal += parseFloat(feature.properties.longitud) || 0;
            } else if (feature.geometry && feature.geometry.type === 'LineString' && feature.geometry.coordinates) {
                // Calcular longitud aproximada para LineStrings si no está definida
                const coords = feature.geometry.coordinates;
                let length = 0;
                for (let i = 1; i < coords.length; i++) {
                    length += L.latLng(coords[i-1][1], coords[i-1][0]).distanceTo(
                        L.latLng(coords[i][1], coords[i][0])
                    ) / 1000; // Convertir a kilómetros
                }
                stats.longitudTotal += length;
            }
        }
        
        // Recolectar departamentos únicos si existe la propiedad
        if (feature.properties.departamento) {
            stats.departamentos.add(feature.properties.departamento);
        } else if (feature.properties.DEPARTAMEN) {
            stats.departamentos.add(feature.properties.DEPARTAMEN);
        } else if (feature.properties.DPTO) {
            stats.departamentos.add(feature.properties.DPTO);
        }
    });
    
    // Redondear la longitud total a 2 decimales
    stats.longitudTotal = Math.round(stats.longitudTotal * 100) / 100;
    
    // Calcular cobertura (porcentaje de departamentos cubiertos, asumiendo 9 departamentos en Bolivia)
    stats.cobertura = Math.min(Math.round((stats.departamentos.size / 9) * 100), 100);
    
    // Actualizar la interfaz de usuario con las estadísticas
    updateStatisticsUI(stats);
    
    return stats;
}

// Actualizar la interfaz de usuario con las estadísticas
function updateStatisticsUI(stats) {
    if (!stats) return;
    
    // Función para formatear números con separadores de miles
    const formatNumber = (num) => {
        return num.toLocaleString('es-ES');
    };
    
    // Función para animar los contadores
    const animateValue = (id, start, end, duration = 2000, isPercentage = false) => {
        const element = document.getElementById(id);
        if (!element) return;
        
        // Si el valor es 0, establecer directamente sin animación
        if (end === 0) {
            element.textContent = isPercentage ? '0%' : '0';
            return;
        }
        
        const range = end - start;
        const minFrame = 30;
        const frames = Math.max(minFrame, Math.abs(range));
        const increment = range / frames;
        const frameDuration = duration / frames;
        let current = start;
        
        const animate = () => {
            current += increment;
            
            // Determinar si hemos alcanzado o superado el valor final
            if ((increment >= 0 && current >= end) || (increment < 0 && current <= end)) {
                if (id === 'longitud') {
                    element.textContent = `${formatNumber(end)} km`;
                } else if (isPercentage) {
                    element.textContent = `${Math.round(end)}%`;
                } else {
                    element.textContent = formatNumber(Math.round(end));
                }
                return;
            }
            
            // Actualizar el valor actual
            if (id === 'longitud') {
                element.textContent = `${formatNumber(parseFloat(current.toFixed(2)))} km`;
            } else if (isPercentage) {
                element.textContent = `${Math.round(current)}%`;
            } else {
                element.textContent = formatNumber(Math.round(current));
            }
            
            requestAnimationFrame(animate);
        };
        
        // Agregar clase de animación
        element.classList.add('updated');
        
        // Iniciar animación
        requestAnimationFrame(animate);
        
        // Eliminar clase de animación después de que termine
        setTimeout(() => {
            element.classList.remove('updated');
        }, duration);
    };
    
    // Actualizar cada estadística con animación
    if (stats.totalElements !== undefined) {
        animateValue('totalElements', 0, stats.totalElements);
    }
    
    if (stats.subestaciones !== undefined) {
        animateValue('subestaciones', 0, stats.subestaciones);
    }
    
    if (stats.lineas !== undefined) {
        animateValue('lineas', 0, stats.lineas);
    }
    
    if (stats.longitudTotal !== undefined) {
        animateValue('longitud', 0, stats.longitudTotal);
    }
    
    if (stats.cobertura !== undefined) {
        animateValue('cobertura', 0, stats.cobertura, 2000, true);
    }
}

// Estilos CSS para notificaciones
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
.notification {
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 15px 25px;
    border-radius: 4px;
    color: white;
    font-weight: 500;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    transform: translateY(100px);
    opacity: 0;
    transition: all 0.3s ease;
    z-index: 2000;
    max-width: 300px;
}

.notification.show {
    transform: translateY(0);
    opacity: 1;
}

.notification.info {
    background-color: #2196f3;
}

.notification.success {
    background-color: #4caf50;
}

.notification.warning {
    background-color: #ff9800;
    color: #333;
}

.notification.error {
    background-color: #f44336;
}

/* Estilos para el modal */
.modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.7);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 3000;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
}

.modal.active {
    opacity: 1;
    visibility: visible;
}

.modal-content {
    background-color: var(--dark-color);
    border-radius: 8px;
    width: 90%;
    max-width: 600px;
    max-height: 80vh;
    overflow-y: auto;
    padding: 20px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    position: relative;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--transparent-light);
}

.modal-header h3 {
    margin: 0;
    color: var(--primary-color);
}

.close-modal {
    background: none;
    border: none;
    color: var(--light-color);
    font-size: 1.5rem;
    cursor: pointer;
    padding: 0 10px;
}

.close-modal:hover {
    color: var(--primary-color);
}

/* Estilos para el botón de detalles */
.btn-details {
    display: block;
    width: 100%;
    padding: 8px;
    margin-top: 10px;
    background-color: var(--primary-color);
    color: var(--dark-color);
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-weight: 500;
    transition: background-color 0.2s;
}

.btn-details:hover {
    background-color: #00acc1;
}

/* Estilos para el marcador de búsqueda */
.search-marker i {
    color: #f44336;
    font-size: 24px;
    text-shadow: 0 0 3px rgba(0, 0, 0, 0.5);
}
`;

document.head.appendChild(notificationStyles);
