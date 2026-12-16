// Scale menus as a unit so their art, labels, and controls retain their proportions.
function updateMenuScale(){
 const frame=document.querySelector('main')
 const width=frame?.clientWidth||window.innerWidth,height=frame?.clientHeight||window.innerHeight
 const scale=Math.min(width/1440,height/900)
 document.documentElement.style.setProperty('--menu-scale',String(scale))
 // Preserve the laptop readability boost, then ease into smaller proportions
 // on large displays. All legends share this scale, including their icons.
 const laptopLegendScale=Math.min(width/1280,height/720)
 const canvasWidth=Math.min(width,height*16/9)
 const largeDisplayMix=Math.min(1,Math.max(0,(canvasWidth-2048)/(3840-2048)))
 const legendScale=Math.min(laptopLegendScale,1.6-.1*largeDisplayMix)
 document.documentElement.style.setProperty('--controller-legend-scale',String(legendScale))
 document.documentElement.style.setProperty('--career-header-scale',String(scale/Math.min(1.15,Math.max(.75,scale))))
}
updateMenuScale()
window.addEventListener('resize',updateMenuScale,{passive:true})
