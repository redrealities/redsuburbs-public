class MapView {
  constructor(center, zoom, layer, lens) {
    this.selectedSuburb = '';
    // The map is embedded on the same origin as the site, so profile links are root-relative.
    // Standalone (server.sh) has no site behind it: link to the local dev workspace.
    this.baseProfilesUrl = Util.env === 'standalone' ? 'http://redsuburbs.localhost' : '';
    this.lens = lens;

    const map = L.map('map', {
      zoomControl: false,
      attributionControl: false,
    }).setView(center, zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://redrealities.com">RedRealities PTY LTD</a> | © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | <a href="#" class="Legend__sources-link">Data sources</a>',
    }).addTo(map);
    L.control.zoom({
      position: 'bottomright'
    }).addTo(map);
    L.control.attribution({
      position: 'bottomleft',
      prefix: false
    }).addTo(map);

    this.map = map;
    this.highlightedLayer = null;
    // No hover while shapes load or layers swap (main.js turns it back on when done):
    // a hidden or replaced shape never gets a mouseout, so its border would stick.
    this.busy = true;
    map.on('movestart zoomstart', () => this.setBusy(true));
    map.on('mouseout', () => this.clearHighlight());
    this.quickView = new QuickView(lens);
    this.mapLegend = new MapLegend(this, lens);
    this.layerSwitch = new LayerSwitch(layer, lens);
  }

  getAreaColor(crimeRank) {
    let x = crimeRank / 100;
    let intensity = 0;
    if(x > 0.5) {
      intensity = Math.log(1 - (x - 0.5) *2) / -5; // 5.5
    }
    if(intensity > 1) intensity = 1;
    const color = tinycolor(`rgba(255, 0, 0, ${intensity})`);
    return color.toRgbString();
  }

  getSuburbColor(crimeRank) {
    let x = Math.ceil(crimeRank / 10) / 10;
    let intensity = x;
    if(intensity === 0.1) intensity = 0;
    const color = tinycolor(`rgba(255, 0, 0, ${intensity})`);
    return color.toRgbString();
  }

  styleSuburb(suburb, className) {
    //if(props.crimeData === null) return {};
    if(suburb === undefined) return {};
    let crimeRank = suburb.properties.crime_rank;
    if(this.lens === 'vr') {
      crimeRank = suburb.properties.violent_rank;
    } else if(this.lens === 'pr') {
      crimeRank = suburb.properties.property_rank;
    }
    let fillColor = 'rgba(0,0,0,0)';
    if(suburb.properties.type === 'suburb') {
      // crimeRank = suburb.properties.mcr;
      fillColor = this.getSuburbColor(crimeRank);
    } else if(suburb.properties.type === 'lga') {
      // crimeRank = suburb.properties.mcr;
      fillColor = this.getSuburbColor(crimeRank);
    } else if(suburb.properties.type === 'state') {
      crimeRank = 80 + (crimeRank/6 * 20);
      fillColor = this.getAreaColor(crimeRank);
    } else {
      fillColor = this.getAreaColor(crimeRank);
    }
    return {
      stroke: suburb.properties.name === this.selectedSuburb,
      //color: 'rgb(255, 73, 23)',
      color: 'rgb(60, 60, 60)',
      opacity: 1,
      fillOpacity: 0.6,
      fillColor: fillColor,
      className: 'rr__map-layer ' + className
    };
  }


  highlightLayer(layer) {
    const suburb = layer.feature;

    // Only one shape is highlighted at a time. mouseout isn't reliable (it's lost when
    // bringToFront() moves the shape, or when a layer is hidden or loads in under the
    // pointer), so clear the previous highlight here instead of waiting for it.
    if(this.highlightedLayer && this.highlightedLayer !== layer) {
      this.unhighlightLayer(this.highlightedLayer);
    }
    this.highlightedLayer = layer;

    layer.setStyle({
      stroke: true,
      //color: 'rgb(232, 73, 23)',
      color: 'rgb(60, 60, 60)',
      opacity: 1
    });
    if(!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
      layer.bringToFront();
    }
    this.quickView.show(suburb);
    // updateHighlightedSuburb(suburb.properties.name);
  }

  mouseClickHandler(event) {
    if(Util.isMobileWidth()) {
      if(!event.layer.options.stroke) {
        if(!this.busy) this.highlightLayer(event.layer);
        return;
      }
    }
    const suburb = event.layer.feature;
    let urlCategory = 'states';
    if(suburb.properties.type === 'suburb') {
      urlCategory = 'suburbs';
    } else if(suburb.properties.type === 'lga') {
      urlCategory = 'lgas';
    }

    if(suburb.id !== undefined) window.open(`${this.baseProfilesUrl}/${urlCategory}/${suburb.properties.key}`, '_top');
  }

  mouseOverHandler(event, highlight = true) {
    if(Util.isMobileWidth() || this.busy) return;
    if(highlight) this.highlightLayer(event.layer);
  }

  mouseOutHandler(event) {
    this.unhighlightLayer(event.layer);
  }

  unhighlightLayer(layer) {
    if(this.highlightedLayer === layer) this.highlightedLayer = null;
    this.quickView.hide();

    if(layer.feature.properties.name === this.selectedSuburb) return;
    layer.setStyle({
      stroke: false
    });
  }

  clearHighlight() {
    if(this.highlightedLayer) this.unhighlightLayer(this.highlightedLayer);
  }

  setBusy(busy) {
    this.busy = busy;
    if(busy) this.clearHighlight();
  }
}
