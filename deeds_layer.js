/* Showcase copy of the deed-lot map layer.
   Family owner names, deed book citations, and real parcels have been
   replaced with fictional "Ancestor A" lots. Geometry is injected as
   __DEEDS_GEOM__ (see data/sample_deeds.json). */
(function(){
  const D=__DEEDS_GEOM__;
  if(!D || !D.strips) return;

  const AMBER="#E0A526", EDGE="#8A5A00";
  const ll=ring=>ring.map(p=>[p[1], p[0]]); // GeoJSON [lon,lat] -> Leaflet [lat,lon]
  const roadsLayer=L.layerGroup(), crownLayer=L.layerGroup(), lotLayer=L.layerGroup(), pinLayer=L.layerGroup();

  const link=id=>(typeof byId!=="undefined"&&byId[id])
    ? `<button type="button" class="namelink" data-p="${id}">${esc(byId[id].name)}</button>`
    : "a sample person";

  // Popup copy for the three sample strips. Fictional.
  const WHO={
    2:{t:"Ancestor A's lot", tag:"deed lot · sample",
       lead:`A sample parcel tied to ${link(6)}. Fictional; not a real grant.`,
       deed:"Sample deed citation (fictional).",
       pos:"Placed on the east side of the sample block."},
    1:{t:"Ancestor B's lot", tag:"deed lot · sample",
       lead:"A neighbouring sample strip. Fictional.",
       deed:"Sample deed citation (fictional).",
       pos:"The middle strip of the sample block."},
    0:{t:"Ancestor C's reserved lot", tag:"deed lot · sample",
       lead:"A reserved sample strip. Fictional.",
       deed:"Named as a neighbour in the sample notes.",
       pos:"The west side of the sample block."},
  };

  function popupFor(k){
    const w=WHO[k]||WHO[2];
    const st=(D.strips||[]).find(s=>s.k===k);
    return `<div class="deedpop"><b>${esc(w.t)}</b><small class="dp-tag">${esc(w.tag)} · sample map</small>`+
      `<p>${w.lead}</p>`+
      `<dl class="dp-f"><dt>Grant</dt><dd>Sample crown grant, three strips. Fictional.</dd>`+
      `<dt>Deed</dt><dd>${esc(w.deed)}</dd>`+
      `<dt>Placement</dt><dd>${esc(w.pos)}</dd></dl></div>`;
  }

  const fill={
    2:{fillOpacity:.5, weight:2.5, dashArray:null},
    1:{fillOpacity:.28, weight:1.8, dashArray:null},
    0:{fillOpacity:.18, weight:1.4, dashArray:"4 3"},
  };
  const polys={}, halos={};

  function lotStyle(k, mode){
    const f=fill[k]||fill[2];
    const sat=mode==="satellite";
    return {
      pane:"deedPane",
      color: sat ? "#fff" : EDGE,
      weight: f.weight,
      fillColor: AMBER,
      fillOpacity: sat ? Math.min(f.fillOpacity+0.1, .7) : f.fillOpacity,
      dashArray: f.dashArray,
    };
  }
  function haloStyle(k, mode){
    const sat=mode==="satellite";
    return {pane:"deedPane", color:"#fff", weight:sat?6:4, fill:false, opacity:sat?.85:.55};
  }

  (D.strips||[]).forEach(s=>{
    const halo=L.polygon(ll(s.ring), haloStyle(s.k, typeof basemapMode==="string"?basemapMode:"relief"));
    halo.addTo(lotLayer); halos[s.k]=halo;
    const p=L.polygon(ll(s.ring), lotStyle(s.k, typeof basemapMode==="string"?basemapMode:"relief"));
    p.bindPopup(()=>popupFor(s.k), {className:"deedpop-wrap", maxWidth:280});
    p.addTo(lotLayer); polys[s.k]=p;
  });

  function applyLotStyle(mode){
    Object.keys(polys).forEach(k=>{
      polys[k].setStyle(lotStyle(+k, mode));
      if(halos[k]) halos[k].setStyle(haloStyle(+k, mode));
    });
    const showCtx=mode==="relief";
    if(showCtx){ if(!map.hasLayer(roadsLayer)) roadsLayer.addTo(map); }
    else if(map.hasLayer(roadsLayer)) map.removeLayer(roadsLayer);
  }

  const pin=L.marker(D.center, {
    pane:"pinPane",
    title:"Sample deed lots",
    icon:L.divIcon({className:"", html:`<div class="deed-pin" title="Sample deed lots"></div>`, iconSize:[16,16], iconAnchor:[8,8]}),
  });
  pin.bindPopup(()=>popupFor(2), {className:"deedpop-wrap", maxWidth:280});
  pin.addTo(pinLayer);

  let on=true;
  function goLot(){
    const bounds=L.latLngBounds((D.strips||[]).flatMap(s=>ll(s.ring)));
    if(bounds.isValid()) map.fitBounds(bounds.pad(0.35));
    if(!on){ lotLayer.addTo(map); pinLayer.addTo(map); on=true; }
    const deed=document.getElementById("mcat-deeds"); if(deed) deed.setAttribute("aria-pressed","true");
  }

  function sync(){
    const z=map.getZoom();
    if(on && z>=11){ if(!map.hasLayer(pinLayer)) pinLayer.addTo(map); }
    else if(map.hasLayer(pinLayer) && z<11) pinLayer.remove();
    const c=document.getElementById("mcat-deeds"); if(c) c.setAttribute("aria-pressed", on?"true":"false");
  }

  (function hookToolbar(){
    const row=document.getElementById("mcat-deeds");
    const jump=document.getElementById("mjump-deeds");
    const div=document.getElementById("mjump-deeds-div");
    if(jump){ jump.hidden=false; jump.textContent="Deed lots (sample)"; jump.onclick=()=>{goLot(); closeMapMenus&&closeMapMenus();}; }
    if(div) div.hidden=false;
    if(row){
      row.addEventListener("click", ()=>{
        on=!on;
        if(on){ lotLayer.addTo(map); pinLayer.addTo(map); }
        else { map.removeLayer(lotLayer); map.removeLayer(pinLayer); }
        sync();
      });
    }
  })();

  // Optional extra lots (same pattern the live site uses for later parcels).
  const LOTS=(D.lots||[]);
  const LC={ "lot-a": {fill:"#C9842A"} };
  const LW={
    "lot-a": {t:"Ancestor F's extra lot", tag:"deed lot · sample",
              lead:"A later sample parcel, slightly aside from the main block. Fictional.",
              deed:"Sample deed citation (fictional)."},
  };
  function lotPopup(id){
    const w=LW[id]||{t:id, tag:"sample", lead:"Fictional sample lot.", deed:""};
    return `<div class="deedpop"><b>${esc(w.t)}</b><small class="dp-tag">${esc(w.tag)} · sample map</small><p>${w.lead}</p><dl class="dp-f"><dt>Deed</dt><dd>${esc(w.deed)}</dd></dl></div>`;
  }
  function lot2Style(id, mode){
    const c=LC[id]||LC["lot-a"], sat=mode==="satellite";
    return {pane:"deedPane", color:sat?"#fff":EDGE, weight:2, fillColor:c.fill, fillOpacity:sat?.55:.4};
  }
  function lot2Halo(mode){ const sat=mode==="satellite"; return {pane:"deedPane", color:"#fff", weight:sat?6:4, fill:false, opacity:sat?.85:.55}; }
  const lot2={}, lot2h={};
  LOTS.forEach(o=>{
    const m0=typeof basemapMode==="string"?basemapMode:"relief";
    const h=L.polygon(ll(o.ring), lot2Halo(m0)); h.addTo(lotLayer); lot2h[o.id]=h;
    const p=L.polygon(ll(o.ring), lot2Style(o.id, m0));
    p.bindPopup(()=>lotPopup(o.id), {className:"deedpop-wrap", maxWidth:280});
    p.addTo(lotLayer); lot2[o.id]=p;
    const mk=L.marker(o.center, {
      pane:"pinPane", title:(LW[o.id]||{}).t||o.id,
      icon:L.divIcon({className:"", html:`<div class="deed-pin"></div>`, iconSize:[16,16], iconAnchor:[8,8]}),
    });
    mk.bindPopup(()=>lotPopup(o.id), {className:"deedpop-wrap", maxWidth:280});
    mk.addTo(pinLayer);
  });

  function goLot2(id){
    const o=LOTS.find(x=>x.id===id); if(!o) return;
    const bounds=L.latLngBounds(ll(o.ring));
    if(bounds.isValid()) map.fitBounds(bounds.pad(0.4));
  }

  const _applyStrips=applyLotStyle;
  window.applyLotStyle=function(mode){
    _applyStrips(mode);
    LOTS.forEach(o=>{
      if(lot2[o.id]) lot2[o.id].setStyle(lot2Style(o.id, mode));
      if(lot2h[o.id]) lot2h[o.id].setStyle(lot2Halo(mode));
    });
  };

  (function addJumps(){
    const k=document.getElementById("mjump-deeds"); if(!k||!k.parentNode) return;
    LOTS.forEach(o=>{
      const b=document.createElement("button"); b.type="button"; b.className="mtb-opt"; b.id="mjump-"+o.id;
      b.setAttribute("role","menuitem"); b.textContent=(LW[o.id]||{}).t||o.id;
      b.onclick=()=>{goLot2(o.id); closeMapMenus&&closeMapMenus();};
      k.parentNode.appendChild(b);
    });
  })();

  lotLayer.addTo(map);
  pinLayer.addTo(map);
  map.on("zoomend", sync);
  sync();
})();
