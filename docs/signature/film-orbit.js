/* Warder Evolution — home integration of the live portal's planetary orbit. */
(()=>{
  "use strict";
  const ns="http://www.w3.org/2000/svg";
  const icons={
    display:["M3 4h18v13H3z","M8 21h8M12 17v4","M7 8v5m4-5v5m-4-2.5h4m3-2.5h2a2.5 2.5 0 0 1 0 5h-2z"],
    grid:["M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
    radio:["M12 9v1m0 0L7 21m5-11 5 11M9 17h6","M8.5 6a5 5 0 0 0 0 7m7-7a5 5 0 0 1 0 7M5 3a9 9 0 0 0 0 13M19 3a9 9 0 0 1 0 13"],
    play:["M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z","M10 8.5l6 3.5-6 3.5z"],
    gear:["M10 2h4l.7 3 2 .9 2.7-1.6 2.8 2.8-1.6 2.7.9 2 3 .7v4l-3 .7-.9 2 1.6 2.7-2.8 2.8-2.7-1.6-2 .9-.7 3h-4l-.7-3-2-.9-2.7 1.6-2.8-2.8 1.6-2.7-.9-2-3-.7v-4l3-.7.9-2-1.6-2.7 2.8-2.8 2.7 1.6 2-.9z","M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0"],
    star:["M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"]
  };
  function makeIcon(key){
    const svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");
    svg.setAttribute("stroke-width","1.5");svg.setAttribute("stroke-linecap","round");
    svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");
    for(const d of (icons[key]||icons.star)){
      const path=document.createElementNS(ns,"path");path.setAttribute("d",d);svg.append(path);
    }
    return svg;
  }
  const iconFor={glass:"display",picon:"grid",radio:"radio",youtube:"play",gsu:"gear",livetv:"display",mediaportal:"play"};
  let activeHero=null;
  function mount(){
    const hero=document.querySelector(".film-orbit"), catalog=document.querySelector("#products .modules");
    if(!hero||!catalog){activeHero=null;return}
    if(activeHero===hero)return;
    const productsTrack=hero.querySelector(".orbit-plane:not(.community-orbit-plane) .planet-track");
    const communityTrack=hero.querySelector(".community-orbit-plane .planet-track");
    if(!productsTrack||!communityTrack)return;
    activeHero=hero;
    const cards=[...catalog.querySelectorAll(":scope > article.module")].map(card=>{
      const a=card.querySelector("h3 a");
      const title=card.querySelector(".module-visual")?.getAttribute("aria-label")||a?.textContent;
      const name=card.id==="glass"?"FullHDGlass":card.id==="gsu"?"GSU":title?.trim().replace(/^Warder\s+/i,"");
      return {name,href:a?.getAttribute("href"),icon:iconFor[card.id],accent:getComputedStyle(card).getPropertyValue("--accent").trim()||"#73dcff"};
    }).filter(p=>p.href&&p.name);
    const config=hero.querySelector("#community-planets");
    const communities=config?[...config.content.querySelectorAll("a[href]")].map(a=>({
      name:a.textContent.trim(),href:a.getAttribute("href"),symbol:a.dataset.symbol||"↗",
      accent:a.dataset.color||"#8ac8ed",community:true
    })).filter(p=>p.name&&/^https:\/\//i.test(p.href)):[];
    hero.classList.add("orbit-rebuilding");
    fillTrack(productsTrack,cards);
    // Use the gaps between inner planets, compensating for the outer ellipse’s 12° tilt.
    fillTrack(communityTrack,communities,cards.length);
    hero.classList.toggle("orbit-ready",!!(cards.length||communities.length));
    void hero.offsetWidth;
    hero.classList.remove("orbit-rebuilding");
  }
  function fillTrack(track,planets,innerCount=0){
    track.replaceChildren();track.style.setProperty("--planet-count",String(Math.max(1,planets.length)));
    planets.forEach((p,i)=>{
      const turn=innerCount>=planets.length
        ? (Math.floor(i*innerCount/planets.length)+.5)/innerCount-12/360
        : i/planets.length;
      const angle=-Math.PI/2+turn*2*Math.PI;
      const slot=document.createElement("div");slot.className="planet-anchor";
      if(p.community)slot.classList.add("community-anchor");
      slot.style.setProperty("--orbit-index",String(i));
      slot.style.setProperty("--x",(50+50*Math.cos(angle)).toFixed(6)+"%");
      slot.style.setProperty("--y",(50+50*Math.sin(angle)).toFixed(6)+"%");
      const counter=document.createElement("div");counter.className="planet-counter";
      const a=document.createElement("a");a.className="planet-link";a.title=p.name;
      a.href=p.href;if(p.community){a.target="_blank";a.rel="noopener noreferrer";a.classList.add("community-planet")}
      a.setAttribute("aria-label",p.name);a.style.setProperty("--planet-accent",p.accent);
      const symbol=document.createElement("span");symbol.className="planet-symbol";symbol.setAttribute("aria-hidden","true");if(p.community){symbol.textContent=p.symbol}else{symbol.append(makeIcon(p.icon))}
      const label=document.createElement("span");label.className="planet-name";label.textContent=p.name;
      a.append(symbol,label);counter.append(a);slot.append(counter);track.append(slot);
    });
    track.hidden=!planets.length;
  }
  addEventListener("warder-page",mount);
  mount();
})();
