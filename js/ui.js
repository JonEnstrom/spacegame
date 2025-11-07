// ui.js
// UI management - HUD and panels

let isPanelOpen = false;

// Update HUD
function updateHUD(velocity, cameraPosition, sceneChildren, forwardThrust) {
    const speed = velocity.length();
    document.getElementById('speed').textContent = `${speed.toFixed(2)} (Thrust: ${forwardThrust.toFixed(2)})`;
    document.getElementById('position').textContent = 
        `${cameraPosition.x.toFixed(0)}, ${cameraPosition.y.toFixed(0)}, ${cameraPosition.z.toFixed(0)}`;
    document.getElementById('objects').textContent = sceneChildren;
    document.getElementById('system').textContent = getCurrentSystem(cameraPosition);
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
            div.innerHTML = `
                <div class="ship-name">${ship.name}</div>
                <div class="ship-cargo">Cargo: ${ship.cargo}</div>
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
}

// Get panel status
function getPanelStatus() {
    return isPanelOpen;
}