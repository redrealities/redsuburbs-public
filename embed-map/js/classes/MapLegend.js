// Floating colour key for the map. Its swatches use MapView's own colour functions, so they
// always match the map. main.js calls setLayer() whenever the visible layer changes, because
// each layer (states, LGAs, suburbs) is ranked on its own scale.
class MapLegend {
  constructor(mapView, lens) {
    this.el = document.getElementById('legend');
    if(this.el === null) throw new Error('Legend element not found');
    this.mapView = mapView;
    this.currentLayer = null;

    this.toggleBtn = this.el.querySelector('.Legend__toggle-btn');
    this.infoBtn = this.el.querySelector('.Legend__info-btn');
    this.details = this.el.querySelector('.Legend__details');
    this.scaleEl = this.el.querySelector('.Legend__scale');
    this.endsEl = this.el.querySelector('.Legend__ends');
    this.miniScaleEl = this.el.querySelector('.Legend__mini-scale');
    this.layerNameEl = this.el.querySelector('.Legend__layer-name');

    const lensNames = { cr: 'Crime level', vr: 'Violent crime', pr: 'Property crime' };
    this.el.querySelector('.Legend__lens-name').textContent = lensNames[lens] || lensNames.cr;

    // Collapsed on load, so the key doesn't cover the map. Turning a phone to landscape collapses it again.
    this.setCollapsed(true);
    window.matchMedia('(max-width: 768px), (max-height: 500px) and (pointer: coarse)').addEventListener('change', e => {
      if(e.matches) this.setCollapsed(true);
    });

    this.toggleBtn.addEventListener('click', () => this.setCollapsed(!this.collapsed));
    this.infoBtn.addEventListener('click', () => this.setCollapsed(!this.collapsed));
    // Delegated, Leaflet re-renders the attribution control
    document.addEventListener('click', e => {
      if(!e.target.closest('.Legend__sources-link')) return;
      e.preventDefault();
      this.open();
    });
  }

  // Opens the key and scrolls to the Crime Rank and data sources details
  open() {
    this.setCollapsed(false);
    this.details.scrollIntoView({ block: 'nearest' });
  }

  setCollapsed(collapsed) {
    this.collapsed = collapsed;
    this.el.classList.toggle('Legend--collapsed', collapsed);
    this.toggleBtn.setAttribute('aria-expanded', String(!collapsed));
    this.infoBtn.setAttribute('aria-expanded', String(!collapsed));
  }

  setLayer(layerName) {
    if(layerName === this.currentLayer) return;
    this.currentLayer = layerName;

    const titles = { states: 'States', lgas: 'Council areas', suburbs: 'Suburbs' };
    this.layerNameEl.textContent = ` · ${titles[layerName] || titles.suburbs}`;

    // Static labels and computed colours only, so plain markup is safe here
    const swatch = (color, extra = '') =>
      `<span class="Legend__swatch${extra}"><span class="Legend__swatch-fill" style="background-color:${color}"></span></span>`;
    const { swatches, ends } = this.getSwatches(layerName);
    this.scaleEl.innerHTML = swatches.map(s => `<div class="Legend__band">${swatch(s.color)}`
      + (s.label ? `<span class="Legend__band-label">${s.label}</span>` : '')
      + `<span class="Legend__band-range">${s.range}</span></div>`).join('');
    this.miniScaleEl.innerHTML = swatches.map(s => swatch(s.color, ' Legend__swatch--mini')).join('');
    // Labels too long for one narrow band go above the scale, at its two ends
    this.endsEl.innerHTML = ends ? ends.map(end => `<span>${end}</span>`).join('') : '';
    this.endsEl.hidden = !ends;
  }

  getSwatches(layerName) {
    if(layerName === 'states') {
      // States are ranked 1-6 and coloured the way MapView.styleSuburb() does it
      return {
        swatches: [1, 2, 3, 4, 5, 6].map(rank => ({
          color: this.mapView.getAreaColor(80 + (rank / 6 * 20)),
          range: String(rank),
        })),
        ends: ['Safest', 'Least safe'],
      };
    }
    // Suburbs and LGAs: one swatch per band, each drawn with a rank from inside the band
    return { swatches: [
      { rank: 10, label: 'Lowest', range: '0–10' },
      { rank: 20, label: 'Low', range: '11–30' },
      { rank: 50, label: 'Moderate', range: '31–60' },
      { rank: 80, label: 'High', range: '61–90' },
      { rank: 100, label: 'Highest', range: '91–100' },
    ].map(band => ({ ...band, color: this.mapView.getSuburbColor(band.rank) })) };
  }
}
