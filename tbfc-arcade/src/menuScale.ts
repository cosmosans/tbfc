// Scale menus as a unit so their art, labels, and controls retain their proportions.
function updateMenuScale(){
 const frame=document.querySelector('main')
 const width=frame?.clientWidth||window.innerWidth,height=frame?.clientHeight||window.innerHeight
 const scale=Math.min(width/1440,height/900)
 document.documentElement.style.setProperty('--menu-scale',String(scale))
 // One readable legend size across menus, including the scaled career canvas.
 document.documentElement.style.setProperty('--controller-legend-scale',String(Math.min(width/1280,height/720)))
 document.documentElement.style.setProperty('--career-header-scale',String(scale/Math.min(1.15,Math.max(.75,scale))))
}
updateMenuScale()
window.addEventListener('resize',updateMenuScale,{passive:true})
