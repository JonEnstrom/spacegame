// ui.js
// UI management - HUD and panels

let isPanelOpen = false;
let isMapOpen = false;
let wasMouseLockedBeforeMap = false;

// Update HUD
function updateHUD(velocity, cameraPosition, sceneChildren, forwardThrust, warpStatus) {
    const speed = velocity.length();

    // Update speed display with warp multiplier if active
    if (warpStatus && (warpStatus.isWarping || warpStatus.isWarpingIn || warpStatus.isWarpingOut)) {
        document.getElementById('speed').textContent = `${speed.toFixed(2)} (WARP x${warpStatus.warpSpeed.toFixed(1)})`;
    } else {
        document.getElementById('speed').textContent = `${speed.toFixed(2)} (Thrust: ${forwardThrust.toFixed(2)})`;
    }

    document.getElementById('position').textContent =
        `${cameraPosition.x.toFixed(0)}, ${cameraPosition.y.toFixed(0)}, ${cameraPosition.z.toFixed(0)}`;
    document.getElementById('objects').textContent = sceneChildren;
    document.getElementById('system').textContent = getCurrentSystem(cameraPosition);

    // Update cargo and fuel displays
    if (typeof updateHUDStats === 'function') {
        updateHUDStats();
    }

    // Update warp status display
    const warpLine = document.getElementById('warpLine');
    const warpStatusElement = document.getElementById('warpStatus');

    if (warpStatus && (warpStatus.isAligningForWarp || warpStatus.isWarping || warpStatus.isWarpingIn || warpStatus.isWarpingOut)) {
        warpLine.style.display = 'block';

        let statusText = '';
        if (warpStatus.isAligningForWarp) {
            statusText = `ALIGNING TO HEADING → ${warpStatus.destination.name}`;
            warpStatusElement.style.color = '#00aaff'; // Blue while aligning
        } else if (warpStatus.isWarpingIn) {
            statusText = `ENGAGING... ${(warpStatus.warpProgress * 100).toFixed(0)}%`;
            warpStatusElement.style.color = '#ffff00'; // Yellow while engaging
        } else if (warpStatus.isWarping) {
            statusText = `ACTIVE - SPEED x${warpStatus.warpSpeed.toFixed(1)}`;
            warpStatusElement.style.color = '#00ff00'; // Green when active
        } else if (warpStatus.isWarpingOut) {
            statusText = `DISENGAGING... ${(warpStatus.warpProgress * 100).toFixed(0)}%`;
            warpStatusElement.style.color = '#ff8800'; // Orange while disengaging
        }

        // Add destination if warping to a system (but not during alignment, since it's already shown)
        if (warpStatus.destination && !warpStatus.isAligningForWarp) {
            statusText += ` → ${warpStatus.destination.name}`;
        }

        warpStatusElement.textContent = statusText;
    } else {
        warpLine.style.display = 'none';
    }
}

// Show planet panel
function showPlanetPanel(planet, cameraPosition) {
    isPanelOpen = true;
    const panel = document.getElementById('planetPanel');
    
    document.getElementById('planetName').textContent = planet.userData.name.toUpperCase();
    
    const distance = cameraPosition.distanceTo(planet.position);
    document.getElementById('planetDistance').textContent = distance.toFixed(1);
    
    const resourcesList = document.getElementById('resourcesList');
    resourcesList.innerHTML = '';
    for (const [resource, amount] of Object.entries(planet.userData.resources)) {
        const div = document.createElement('div');
        div.className = 'resource-item';
        div.innerHTML = `<span>${resource}</span><span>${amount.toLocaleString()} units</span>`;
        resourcesList.appendChild(div);
    }
    
    const shipsList = document.getElementById('shipsList');
    shipsList.innerHTML = '';
    if (planet.userData.ships.length === 0) {
        shipsList.innerHTML = '<div style="text-align: center; color: #666;">No ships currently in orbit</div>';
    } else {
        planet.userData.ships.forEach(ship => {
            const div = document.createElement('div');
            div.className = 'ship-item';
            const cargoPercent = ship.cargoCapacity ? Math.round((ship.currentCargo / ship.cargoCapacity) * 100) : 0;
            const fuelPercent = ship.fuelCapacity ? Math.round((ship.currentFuel / ship.fuelCapacity) * 100) : 0;

            // Build inventory list if ship has inventory
            let inventoryHTML = '';
            if (ship.inventory && ship.inventory.slots && ship.inventory.slots.length > 0) {
                inventoryHTML = '<div style="margin-top: 8px; font-size: 11px; color: #888;">';
                inventoryHTML += '<div style="margin-bottom: 4px;">Inventory:</div>';
                ship.inventory.slots.forEach(slot => {
                    if (slot && slot.itemId) {
                        const item = ITEM_TYPES[slot.itemId];
                        if (item) {
                            inventoryHTML += `<div style="margin-left: 10px;">• ${item.name} x${slot.quantity}</div>`;
                        }
                    }
                });
                inventoryHTML += '</div>';
            }

            div.innerHTML = `
                <div class="ship-name">${ship.name}</div>
                <div class="ship-cargo">Capacity: ${ship.currentCargo || 0}/${ship.cargoCapacity || 0} (${cargoPercent}%) | Fuel: ${ship.currentFuel || 0}/${ship.fuelCapacity || 0} (${fuelPercent}%)</div>
                ${inventoryHTML}
            `;
            shipsList.appendChild(div);
        });
    }
    
    panel.classList.add('visible');
    
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }
}

// Close planet panel
function closePlanetPanel() {
    isPanelOpen = false;
    document.getElementById('planetPanel').classList.remove('visible');
    
    const orbitStatus = getOrbitStatus();
    if (!orbitStatus.isOrbiting) {
        const canvas = document.getElementById('gameCanvas');
        canvas.requestPointerLock();
    }
}

// Setup UI event listeners
function setupUIListeners() {
    document.getElementById('closePanel').addEventListener('click', closePlanetPanel);
    document.getElementById('closeMapPanel').addEventListener('click', closeMapPanel);
}

// Get panel status
function getPanelStatus() {
    const inventoryOpen = typeof getInventoryStatus === 'function' ? getInventoryStatus() : false;
    return isPanelOpen || isMapOpen || inventoryOpen;
}

// Toggle map panel
function toggleMapPanel() {
    if (isMapOpen) {
        closeMapPanel();
    } else {
        showMapPanel();
    }
}

// Show map panel
function showMapPanel() {
    isMapOpen = true;
    const panel = document.getElementById('mapPanel');

    // Store if mouse was locked before opening map
    wasMouseLockedBeforeMap = !!document.pointerLockElement;

    // Exit pointer lock to allow clicking on map items
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }

    // Render the graphical map
    renderGalacticMap();

    panel.classList.add('visible');
}

// Render the graphical galactic map
function renderGalacticMap() {
    const canvas = document.getElementById('mapCanvas');
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 10, 1)';
    ctx.fillRect(0, 0, width, height);

    // Get current camera position
    const cameraPos = gameCamera.position;
    const currentSystemName = getCurrentSystem(cameraPos);

    // Calculate bounds of all systems (using X and Z coordinates)
    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    solarSystems.forEach(system => {
        minX = Math.min(minX, system.center.x);
        maxX = Math.max(maxX, system.center.x);
        minZ = Math.min(minZ, system.center.z);
        maxZ = Math.max(maxZ, system.center.z);
    });

    // Add player position to bounds calculation
    minX = Math.min(minX, cameraPos.x);
    maxX = Math.max(maxX, cameraPos.x);
    minZ = Math.min(minZ, cameraPos.z);
    maxZ = Math.max(maxZ, cameraPos.z);

    // Add padding
    const padding = 60;
    const rangeX = maxX - minX || 1;
    const rangeZ = maxZ - minZ || 1;

    // Calculate scale to fit all systems on the map
    const scaleX = (width - padding * 2) / rangeX;
    const scaleZ = (height - padding * 2) / rangeZ;
    const scale = Math.min(scaleX, scaleZ);

    // Helper function to convert 3D position to 2D canvas position
    function worldToCanvas(x, z) {
        const canvasX = padding + (x - minX) * scale;
        const canvasY = padding + (z - minZ) * scale;
        return { x: canvasX, y: canvasY };
    }

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    const gridSize = 50000; // Grid spacing in world units

    for (let x = Math.floor(minX / gridSize) * gridSize; x <= maxX; x += gridSize) {
        const pos1 = worldToCanvas(x, minZ);
        const pos2 = worldToCanvas(x, maxZ);
        ctx.beginPath();
        ctx.moveTo(pos1.x, pos1.y);
        ctx.lineTo(pos2.x, pos2.y);
        ctx.stroke();
    }

    for (let z = Math.floor(minZ / gridSize) * gridSize; z <= maxZ; z += gridSize) {
        const pos1 = worldToCanvas(minX, z);
        const pos2 = worldToCanvas(maxX, z);
        ctx.beginPath();
        ctx.moveTo(pos1.x, pos1.y);
        ctx.lineTo(pos2.x, pos2.y);
        ctx.stroke();
    }

    // Draw connection lines from player to all systems (faint)
    const playerPos = worldToCanvas(cameraPos.x, cameraPos.z);
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);

    solarSystems.forEach(system => {
        const systemPos = worldToCanvas(system.center.x, system.center.z);
        ctx.beginPath();
        ctx.moveTo(playerPos.x, playerPos.y);
        ctx.lineTo(systemPos.x, systemPos.y);
        ctx.stroke();
    });

    ctx.setLineDash([]);

    // Store system positions for click detection
    const systemPositions = [];

    // Draw solar systems
    solarSystems.forEach(system => {
        const pos = worldToCanvas(system.center.x, system.center.z);
        const isCurrent = system.name === currentSystemName;

        systemPositions.push({
            system: system,
            x: pos.x,
            y: pos.y,
            radius: isCurrent ? 12 : 10
        });

        // Draw system glow
        const gradient = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 20);
        if (isCurrent) {
            gradient.addColorStop(0, 'rgba(0, 255, 0, 0.6)');
            gradient.addColorStop(1, 'rgba(0, 255, 0, 0)');
        } else {
            gradient.addColorStop(0, 'rgba(255, 255, 0, 0.4)');
            gradient.addColorStop(1, 'rgba(255, 255, 0, 0)');
        }
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
        ctx.fill();

        // Draw system circle
        ctx.fillStyle = isCurrent ? '#0f0' : '#ff0';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isCurrent ? 8 : 6, 0, Math.PI * 2);
        ctx.fill();

        // Draw system border
        ctx.strokeStyle = isCurrent ? '#0f0' : '#ff0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, isCurrent ? 12 : 10, 0, Math.PI * 2);
        ctx.stroke();

        // Draw system name
        ctx.fillStyle = isCurrent ? '#0f0' : '#ff0';
        ctx.font = 'bold 12px "Courier New"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(system.name, pos.x, pos.y + 18);

        // Draw distance from player
        const systemPos3D = new THREE.Vector3(system.center.x, system.center.y, system.center.z);
        const distance = cameraPos.distanceTo(systemPos3D);
        ctx.fillStyle = '#888';
        ctx.font = '10px "Courier New"';
        ctx.fillText(`${distance.toFixed(0)} units`, pos.x, pos.y + 32);
    });

    // Draw player position
    ctx.fillStyle = '#0ff';
    ctx.shadowColor = '#0ff';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw player indicator
    ctx.strokeStyle = '#0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y, 10, 0, Math.PI * 2);
    ctx.stroke();

    // Draw player label
    ctx.fillStyle = '#0ff';
    ctx.font = 'bold 11px "Courier New"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('YOU', playerPos.x, playerPos.y - 15);

    // Add click handler to canvas
    canvas.onclick = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        // Check if click is on a system
        for (const sysPos of systemPositions) {
            const dx = clickX - sysPos.x;
            const dy = clickY - sysPos.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance <= sysPos.radius + 8) { // Add extra clickable area
                if (sysPos.system.name !== currentSystemName) {
                    setWarpDestination(sysPos.system, gameCamera.position);
                    closeMapPanel();
                }
                break;
            }
        }
    };

    // Add hover effect
    canvas.onmousemove = (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        let hovering = false;
        for (const sysPos of systemPositions) {
            const dx = mouseX - sysPos.x;
            const dy = mouseY - sysPos.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance <= sysPos.radius + 8 && sysPos.system.name !== currentSystemName) {
                hovering = true;
                canvas.style.cursor = 'pointer';
                break;
            }
        }

        if (!hovering) {
            canvas.style.cursor = 'crosshair';
        }
    };
}

// Close map panel
function closeMapPanel() {
    isMapOpen = false;
    document.getElementById('mapPanel').classList.remove('visible');

    // Restore pointer lock if it was locked before opening the map
    if (wasMouseLockedBeforeMap) {
        const canvas = document.getElementById('gameCanvas');
        canvas.requestPointerLock();
    }
}

// Get map status
function getMapStatus() {
    return isMapOpen;
}

// Update warp journey progress panel
function updateWarpJourneyPanel(warpStatus, cameraPosition) {
    const panel = document.getElementById('warpJourneyPanel');

    if (warpStatus && warpStatus.destination && (warpStatus.isWarping || warpStatus.isWarpingIn || warpStatus.isWarpingOut)) {
        // Show panel
        panel.classList.add('visible');

        // Update system names
        const originName = warpStatus.origin ? warpStatus.origin.name : 'Unknown';
        const destName = warpStatus.destination.name;

        document.getElementById('journeyOrigin').textContent = originName;
        document.getElementById('journeyDestination').textContent = destName;

        // Calculate progress
        if (warpStatus.origin && warpStatus.destination) {
            const originPos = new THREE.Vector3(
                warpStatus.origin.center.x,
                warpStatus.origin.center.y,
                warpStatus.origin.center.z
            );
            const destPos = new THREE.Vector3(
                warpStatus.destination.center.x,
                warpStatus.destination.center.y,
                warpStatus.destination.center.z
            );

            // Calculate total distance
            const totalDistance = originPos.distanceTo(destPos);

            // Calculate distance traveled
            const distanceFromOrigin = cameraPosition.distanceTo(originPos);

            // Calculate progress percentage (clamped 0-100)
            let progress = (distanceFromOrigin / totalDistance) * 100;
            progress = Math.max(0, Math.min(100, progress));

            // Update ship position on the line
            const shipElement = document.getElementById('journeyShip');
            shipElement.style.left = `${progress}%`;

            // Update percentage text
            document.getElementById('journeyPercent').textContent = `${progress.toFixed(1)}%`;
        }
    } else {
        // Hide panel
        panel.classList.remove('visible');
    }
}