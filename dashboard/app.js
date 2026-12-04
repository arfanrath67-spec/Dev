// Viewer never requests camera or screen capture from the visitor.
// The Android owner must explicitly approve capture on the device.
const button=document.querySelector("#connect"),input=document.querySelector("#invite"),status=document.querySelector("#status");
button.addEventListener("click",()=>{if(!input.value.trim()){status.textContent="Enter an invitation first.";return;}status.textContent="Invitation entered. Configure authenticated signaling and owner consent before connecting; no capture has started.";});