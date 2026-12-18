(function(root) {
  'use strict';
  const courses = [
    [
      [755,395],[900,480],[1120,485],[1330,447],[1690,260],[1960,320],
      [1810,535],[1650,890],[1370,890],[890,970],[730,671],[178,556]
    ],
    [
      [324,807],[510,1090],[720,1090],[849,695],[1190,535],[1480,225],
      [1815,321],[1880,652],[2175,655],[2570,435],[2735,659],
      [2734,971],[2250,1130],[1900,1110],[1390,913],[1220,603],[775,614],
      [614,775],[318,766],[183,524]
    ],
    [
      [260,195],[731,280],[703,668],[670,895],[819,1313],[1255,1325],
      [1320,853],[1910,721],[1950,568],[2215,365],[2680,365],[3060,248],[3320,531],
      [3330,1150],[3190,1260],[3033,1306],[2802,897],[2530,887],[2290,863],[2270,1270],
      [2224,1503],[1440,1503],[1237,992],[1250,605],[825,585],[664,753],[175,784]
    ]
  ];
  const gear = [[],[1],[1,2]];
  function pilot(s, route, clean = false) {
    const points = courses[s.index], p=s.player;
    let [x,y]=points[route.i];
    if(Math.hypot(x-p.x,y-p.y)<42 && route.i+1<points.length) {
      [x,y]=points[++route.i];
    }
    const vx=(x-p.x)/42,vy=(y-p.y)/42;
    const alert=s.foes.some(e=>Math.hypot(e.x-p.x,e.y-p.y)<235&&!e.stun);
    const pulse=s.index===2 ? [0,241,553,966,1280,1790,2031].includes(s.ticks) : (s.ticks===0 || alert) && (clean || s.index>0 || s.ticks===0 || s.hits>0);
    return {x:vx,y:vy,pulse:pulse && s.cooldown===0};
  }
  const api = {courses,gear,pilot};
  if(typeof module!=='undefined') module.exports=api;
  else root.Routes=api;
})(globalThis);
