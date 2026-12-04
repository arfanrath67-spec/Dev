// Viewer-side WebRTC receiver. This page never calls getUserMedia() or getDisplayMedia().
const $ = (selector) => document.querySelector(selector);
const button = $("#connect");
const input = $("#invite");
const status = $("#status");
const cameraVideo = $("#camera");
const screenVideo = $("#screen");
let socket = null;
let peer = null;
let closedByUser = false;
let queuedIce = [];

function setStatus(message) { status.textContent = message; }
function parseInvitation(raw) {
  const value = raw.trim();
  if (!value) throw new Error("Paste an invitation first.");
  if (value.startsWith("{")) {
    const data = JSON.parse(value);
    if (!data.workerUrl || !data.sessionId || !data.token) throw new Error("Invitation JSON must include workerUrl, sessionId and token.");
    return { workerUrl: data.workerUrl, sessionId: data.sessionId, token: data.token };
  }
  const url = new URL(value);
  const match = url.pathname.match(/\/session\/([a-f0-9-]+)\/ws$/i);
  if (!match || !url.searchParams.get("token")) throw new Error("Use the full session WebSocket invitation URL or invitation JSON.");
  return { workerUrl: url.origin, sessionId: match[1], token: url.searchParams.get("token") };
}
function send(message) {
  if (!socket || socket.readyState !== WebSocket.OPEN) throw new Error("Signaling connection is not open.");
  socket.send(JSON.stringify(message));
}
function stopLocal(reason = "Disconnected.") {
  closedByUser = true;
  if (peer) { peer.ontrack = null; peer.close(); peer = null; }
  if (socket) { socket.close(); socket = null; }
  cameraVideo.srcObject = null;
  screenVideo.srcObject = null;
  queuedIce = [];
  button.disabled = false;
  button.textContent = "Connect";
  setStatus(reason);
}
async function handleSignal(message) {
  if (!peer) return;
  if (message.type === "consent-status") {
    if (!message.approved) stopLocal("Owner has not approved sharing or has revoked consent.");
    else setStatus("Owner approved. Waiting for the owner's media offer…");
    return;
  }
  if (message.type === "offer") {
    await peer.setRemoteDescription(message.description);
    for (const candidate of queuedIce) await peer.addIceCandidate(candidate);
    queuedIce = [];
    const answer = await peer.createAnswer();
    await peer.setLocalDescription(answer);
    send({ type: "answer", description: peer.localDescription });
    setStatus("Answer sent. Waiting for approved media tracks…");
  } else if (message.type === "ice-candidate" && message.candidate) {
    const candidate = new RTCIceCandidate(message.candidate);
    if (peer.remoteDescription) await peer.addIceCandidate(candidate);
    else queuedIce.push(candidate);
  } else if (message.type === "stop") {
    stopLocal("Owner stopped sharing.");
  }
}
async function connect() {
  let invitation;
  try { invitation = parseInvitation(input.value); }
  catch (error) { setStatus(error.message); return; }
  closedByUser = false;
  button.disabled = true;
  button.textContent = "Connecting…";
  try {
    const base = invitation.workerUrl.replace(/^http:/, "ws:").replace(/^https:/, "wss:").replace(/\/$/, "");
    socket = new WebSocket(`${base}/session/${encodeURIComponent(invitation.sessionId)}/ws?role=viewer&token=${encodeURIComponent(invitation.token)}`);
    peer = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    const receivedStreams = new Map();
    peer.ontrack = (event) => {
      const stream = event.streams[0] || new MediaStream([event.track]);
      receivedStreams.set(stream.id, stream);
      const streams = [...receivedStreams.values()];
      if (streams.length === 1) cameraVideo.srcObject = streams[0];
      else { cameraVideo.srcObject = streams[0]; screenVideo.srcObject = streams[1]; }
      setStatus("Media received. The owner can stop sharing at any time.");
    };
    peer.onicecandidate = (event) => {
      if (event.candidate && socket?.readyState === WebSocket.OPEN) send({ type: "ice-candidate", candidate: event.candidate });
    };
    peer.onconnectionstatechange = () => {
      if (peer && ["failed", "disconnected", "closed"].includes(peer.connectionState)) setStatus(`Media connection: ${peer.connectionState}.`);
    };
    socket.onopen = () => setStatus("Connected to signaling. Waiting for owner approval…");
    socket.onmessage = async (event) => {
      try { await handleSignal(JSON.parse(event.data)); }
      catch (error) { setStatus(`Signaling error: ${error.message}`); }
    };
    socket.onerror = () => setStatus("Signaling connection error. Check the Worker URL and invitation.");
    socket.onclose = () => { if (!closedByUser) stopLocal("Signaling connection closed."); };
  } catch (error) {
    stopLocal(`Could not connect: ${error.message}`);
  }
}
button.addEventListener("click", connect);
