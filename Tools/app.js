// Grab the buttons and feature panels by their id
const btnChart = document.getElementById('btn-chart');
const btnConditions = document.getElementById('btn-conditions');
const chartFeatures = document.getElementById('chart-features');
const conditionsFeatures = document.getElementById('conditions-features');

// When Chart Explorer is clicked
btnChart.addEventListener('click', function() {
  btnChart.classList.add('active');
  btnConditions.classList.remove('active');
  chartFeatures.style.display = 'flex';
  conditionsFeatures.style.display = 'none';
});

// When Water Conditions is clicked
btnConditions.addEventListener('click', function() {
  btnConditions.classList.add('active');
  btnChart.classList.remove('active');
  conditionsFeatures.style.display = 'flex';
  chartFeatures.style.display = 'none';
});

// Reusable function to handle button groups
function setActiveButton(clickedBtn, btnGroup) {
  btnGroup.forEach(function(btn) {
    btn.classList.remove('active');
  });
  clickedBtn.classList.add('active');
}

// Base layer buttons - wired to map (defined below)
const baseLayerBtns = document.querySelectorAll('.base-btn');

// Water conditions buttons - SST and Chlorophyll as one group
const tempBtns = document.querySelectorAll('.temp-btn');
const colorBtns = document.querySelectorAll('.color-btn');
const allConditionBtns = [...tempBtns, ...colorBtns];

allConditionBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    setActiveButton(btn, allConditionBtns);
  });
});

// Region cascading dropdown
const regionPrimary = document.getElementById('region-primary');
const regionSecondary = document.getElementById('region-secondary');

// Sub regions data
const subRegions = {
  california: [
    { value: 'socal', label: 'Southern California', active: true },
    { value: 'zone5', label: 'Morro Bay / Point Conception', active: false },
    { value: 'zone4', label: 'Monterey / Central Coast', active: false },
    { value: 'zone3', label: 'San Francisco / Bay Area', active: false },
    { value: 'zone2', label: 'Upper NorCal', active: false },
    { value: 'zone1', label: 'Northern California', active: false },
  ],
  baja: [
    { value: 'baja-north', label: 'Baja Pacific North', active: true },
    { value: 'baja-central', label: 'Baja Pacific Central', active: false },
    { value: 'baja-south', label: 'Baja Pacific South', active: false },
    { value: 'baja-cabo', label: 'Los Cabos / East Cape', active: false },
    { value: 'baja-sanfelipe', label: 'San Felipe / Bahia Gonzaga', active: false },
    { value: 'baja-bola', label: 'Bahia de Los Angeles', active: false },
    { value: 'baja-mulege', label: 'Santa Rosalia / Mulege', active: false },
    { value: 'baja-loreto', label: 'Loreto / La Paz', active: false },
  ]
};

// When primary region changes
regionPrimary.addEventListener('change', function() {
  const selected = regionPrimary.value;

  if (!selected) {
    regionSecondary.style.display = 'none';
    return;
  }

  regionSecondary.innerHTML = '<option value="">Select Region</option>';

  subRegions[selected].forEach(function(region) {
    const option = document.createElement('option');
    option.value = region.value;
    option.textContent = region.active ? region.label : region.label + ' (Coming Soon)';
    if (!region.active) option.disabled = true;
    regionSecondary.appendChild(option);
  });

  regionSecondary.style.display = 'block';
});

// ── MAP SETUP ──────────────────────────────────────────────

// ── BASE TILE LAYERS ───────────────────────────────────────

// Nautical - NOAA ENC Chart Display Service (traditional paper chart style)
const nautical = L.tileLayer.wms(
  'https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/ENCOnline/MapServer/exts/MaritimeChartService/WMSServer',
  {
    layers: '0,1,2,3,4,5,6,7',
    format: 'image/png',
    transparent: true,
    attribution: 'NOAA ENC Charts',
    maxZoom: 18
  }
);

// Sonar - NOAA ENC High Detail
const sonar = L.tileLayer.wms(
  'https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/ENCOnline/MapServer/exts/MaritimeChartService/WMSServer',
  {
    layers: '0,1,2,3,4,5,6,7',
    format: 'image/png',
    transparent: true,
    attribution: 'NOAA ENC Charts',
    maxZoom: 18
  }
);

// US Gov - NOAA RNC Raster Chart
const usgov = L.tileLayer.wms(
  'https://seamlessrnc.nauticalcharts.noaa.gov/arcgis/services/RNC/NOAA_RNC/ImageServer/WMSServer',
  {
    layers: '0',
    format: 'image/png',
    transparent: true,
    attribution: 'NOAA RNC',
    maxZoom: 18
  }
);

// ── OVERLAY LAYERS ─────────────────────────────────────────

// Relief Shading - GEBCO bathymetric color gradient
const reliefShading = L.tileLayer(
  'https://tiles.arcgis.com/tiles/C8EMgrsFcRFL6LrL/arcgis/rest/services/GEBCO_basemap_NOTIDE/MapServer/tile/{z}/{y}/{x}',
  { attribution: 'GEBCO Bathymetric Chart', maxZoom: 18, opacity: 0.6 }
);

// Satellite - ESRI World Imagery at low opacity so chart shows through
const satelliteOverlay = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  { attribution: 'ESRI World Imagery', maxZoom: 18, opacity: 0.5 }
);

// Sonar Imagery - ESRI Ocean Reference
const sonarImagery = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}',
  { attribution: 'ESRI Ocean Reference', maxZoom: 18, opacity: 0.7 }
);

// ── MAP INITIALIZATION ─────────────────────────────────────

const map = L.map('map', {
  center: [32.7, -117.5],
  zoom: 8,
  layers: [nautical]
});

// ── BASE LAYER BUTTONS ─────────────────────────────────────
let currentBase = nautical;
let currentOverlay = null;

const overlayBtns = document.querySelectorAll('.overlay-btn');

function resetOverlay() {
  if (currentOverlay) {
    map.removeLayer(currentOverlay);
    currentOverlay = null;
  }
  const noOverlayBtn = document.querySelector('.overlay-btn');
  setActiveButton(noOverlayBtn, overlayBtns);
}

function disableOverlays() {
  overlayBtns.forEach(function(btn) {
    if (btn.textContent.trim() !== 'No Overlay') {
      btn.style.opacity = '0.3';
      btn.style.pointerEvents = 'none';
    }
  });
}

function enableOverlays() {
  overlayBtns.forEach(function(btn) {
    btn.style.opacity = '1';
    btn.style.pointerEvents = 'auto';
  });
}

baseLayerBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    setActiveButton(btn, baseLayerBtns);
    map.removeLayer(currentBase);
    resetOverlay();

    const label = btn.textContent.trim();

    if (label === 'Nautical') {
      currentBase = nautical;
      enableOverlays();
    }
    if (label === 'Sonar') {
      currentBase = sonar;
      enableOverlays();
    }
    if (label === 'US Gov') {
      currentBase = usgov;
      disableOverlays();
    }

    map.addLayer(currentBase);
  });
});

// ── OVERLAY BUTTONS ────────────────────────────────────────
overlayBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    setActiveButton(btn, overlayBtns);

    if (currentOverlay) {
      map.removeLayer(currentOverlay);
      currentOverlay = null;
    }

    const label = btn.textContent.trim();
    if (label === 'Satellite Imagery') {
      currentOverlay = satelliteOverlay;
      map.addLayer(currentOverlay);
    }
    if (label === 'Relief Shading') {
      currentOverlay = reliefShading;
      map.addLayer(currentOverlay);
    }
    if (label === 'Sonar Imagery') {
      currentOverlay = sonarImagery;
      map.addLayer(currentOverlay);
    }
  });
});

// ── REGION MAP NAVIGATION ──────────────────────────────────
const regionCoords = {
  'socal': [32.7, -117.5],
  'baja-north': [31.8, -116.6],
};

regionSecondary.addEventListener('change', function() {
  const selected = regionSecondary.value;
  if (regionCoords[selected]) {
    map.flyTo(regionCoords[selected], 8);
  }
});