// trading.js
// Trading UI and merchant interaction system

let isTradingOpen = false;
let currentMerchant = null;
let tradeViewerScene = null;
let tradeViewerCamera = null;
let tradeViewerRenderer = null;
let tradeViewerModel = null;
let draggedTradeItem = null; // {source: 'player'|'merchant'|'playerOffer'|'merchantOffer', index: number, itemData: {...}}

// Trade offer slots (what items are being offered in the trade)
let playerOfferItems = [null, null, null, null, null]; // 5 slots
let merchantOfferItems = [null, null, null, null, null]; // 5 slots

// Initialize trading system
function initializeTradingSystem() {
    setupTradingUI();
    setupTradingEventListeners();
}

// Setup trading UI elements
function setupTradingUI() {
    // Create player's trading grid (20 slots, 3 columns)
    const playerGrid = document.getElementById('playerTradingGrid');
    playerGrid.innerHTML = '';
    for (let i = 0; i < playerInventory.maxSlots; i++) {
        const slot = document.createElement('div');
        slot.className = 'trading-slot empty';
        slot.setAttribute('data-slot-index', i);
        slot.setAttribute('data-source', 'player');

        // Add drag and drop event listeners
        slot.addEventListener('dragstart', handleTradeDragStart);
        slot.addEventListener('dragend', handleTradeDragEnd);
        slot.addEventListener('dragover', handleTradeDragOver);
        slot.addEventListener('dragleave', handleTradeDragLeave);
        slot.addEventListener('drop', handleTradeDrop);
        slot.addEventListener('mouseenter', handleTradeSlotHover);

        playerGrid.appendChild(slot);
    }

    // Create merchant's trading grid (20 slots, 3 columns)
    const merchantGrid = document.getElementById('merchantTradingGrid');
    merchantGrid.innerHTML = '';
    for (let i = 0; i < 20; i++) {
        const slot = document.createElement('div');
        slot.className = 'trading-slot empty';
        slot.setAttribute('data-slot-index', i);
        slot.setAttribute('data-source', 'merchant');

        // Add drag and drop event listeners
        slot.addEventListener('dragstart', handleTradeDragStart);
        slot.addEventListener('dragend', handleTradeDragEnd);
        slot.addEventListener('dragover', handleTradeDragOver);
        slot.addEventListener('dragleave', handleTradeDragLeave);
        slot.addEventListener('drop', handleTradeDrop);
        slot.addEventListener('mouseenter', handleTradeSlotHover);

        merchantGrid.appendChild(slot);
    }

    // Create player offer slots
    const playerOfferSlots = document.getElementById('playerOfferSlots');
    playerOfferSlots.innerHTML = '';
    for (let i = 0; i < 5; i++) {
        const slot = document.createElement('div');
        slot.className = 'trade-slot empty';
        slot.setAttribute('data-slot-index', i);
        slot.setAttribute('data-source', 'playerOffer');

        // Add drag and drop event listeners
        slot.addEventListener('dragstart', handleTradeDragStart);
        slot.addEventListener('dragend', handleTradeDragEnd);
        slot.addEventListener('dragover', handleTradeDragOver);
        slot.addEventListener('dragleave', handleTradeDragLeave);
        slot.addEventListener('drop', handleTradeDrop);
        slot.addEventListener('mouseenter', handleTradeSlotHover);

        playerOfferSlots.appendChild(slot);
    }

    // Create merchant offer slots
    const merchantOfferSlots = document.getElementById('merchantOfferSlots');
    merchantOfferSlots.innerHTML = '';
    for (let i = 0; i < 5; i++) {
        const slot = document.createElement('div');
        slot.className = 'trade-slot empty';
        slot.setAttribute('data-slot-index', i);
        slot.setAttribute('data-source', 'merchantOffer');

        // Add drag and drop event listeners
        slot.addEventListener('dragstart', handleTradeDragStart);
        slot.addEventListener('dragend', handleTradeDragEnd);
        slot.addEventListener('dragover', handleTradeDragOver);
        slot.addEventListener('dragleave', handleTradeDragLeave);
        slot.addEventListener('drop', handleTradeDrop);
        slot.addEventListener('mouseenter', handleTradeSlotHover);

        merchantOfferSlots.appendChild(slot);
    }

    // Initialize 3D viewer for trade preview
    initializeTradeViewer();
}

// Initialize 3D viewer for trade preview
function initializeTradeViewer() {
    const viewerContainer = document.getElementById('tradeModelViewer');
    const width = viewerContainer.clientWidth || 400;
    const height = viewerContainer.clientHeight || 250;

    // Create scene
    tradeViewerScene = new THREE.Scene();
    tradeViewerScene.background = null;

    // Create camera
    tradeViewerCamera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    tradeViewerCamera.position.set(0, 1, 4);
    tradeViewerCamera.lookAt(0, 0, 0);

    // Create renderer
    tradeViewerRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    tradeViewerRenderer.setSize(width, height);
    tradeViewerRenderer.setClearColor(0x000000, 0);
    viewerContainer.innerHTML = '';
    viewerContainer.appendChild(tradeViewerRenderer.domElement);

    // Add lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    tradeViewerScene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
    directionalLight.position.set(5, 5, 5);
    tradeViewerScene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0x00ffff, 0.5);
    directionalLight2.position.set(-5, 3, -5);
    tradeViewerScene.add(directionalLight2);

    // Start animation loop
    animateTradeViewer();
}

// Animate trade viewer
function animateTradeViewer() {
    requestAnimationFrame(animateTradeViewer);

    // Rotate model if present and trading is open
    if (tradeViewerModel && isTradingOpen) {
        tradeViewerModel.rotation.y += 0.01;
        tradeViewerModel.rotation.x += 0.005;
    }

    // Always render when trading is open
    if (tradeViewerRenderer && tradeViewerScene && tradeViewerCamera) {
        if (isTradingOpen) {
            tradeViewerRenderer.render(tradeViewerScene, tradeViewerCamera);
        }
    }
}

// Update trade model viewer
function updateTradeModelViewer(item) {
    // Remove existing model
    if (tradeViewerModel) {
        tradeViewerScene.remove(tradeViewerModel);
        tradeViewerModel = null;
    }

    if (!item) return;

    // Use cached model if available
    if (loadedModels[item.id]) {
        tradeViewerModel = loadedModels[item.id].clone();
        tradeViewerScene.add(tradeViewerModel);
    } else {
        // Create placeholder model
        createPlaceholderModelForTrade(item);
    }
}

// Create placeholder geometry for trade viewer
function createPlaceholderModelForTrade(item) {
    let geometry;

    switch(item.category) {
        case ITEM_CATEGORIES.RESOURCE:
            geometry = new THREE.DodecahedronGeometry(1, 0);
            break;
        case ITEM_CATEGORIES.FUEL:
            geometry = new THREE.CylinderGeometry(0.5, 0.5, 1.5, 8);
            break;
        case ITEM_CATEGORIES.WEAPON:
            geometry = new THREE.BoxGeometry(2, 0.5, 0.5);
            break;
        case ITEM_CATEGORIES.COMPONENT:
            geometry = new THREE.TorusGeometry(0.7, 0.3, 16, 32);
            break;
        case ITEM_CATEGORIES.CARGO:
            geometry = new THREE.BoxGeometry(1, 1, 1);
            break;
        case ITEM_CATEGORIES.CONSUMABLE:
            geometry = new THREE.SphereGeometry(0.6, 16, 16);
            break;
        default:
            geometry = new THREE.BoxGeometry(1, 1, 1);
    }

    const material = new THREE.MeshStandardMaterial({
        color: getCategoryColor(item.category),
        metalness: 0.6,
        roughness: 0.4,
        emissive: getCategoryColor(item.category),
        emissiveIntensity: 0.2
    });

    tradeViewerModel = new THREE.Mesh(geometry, material);
    tradeViewerScene.add(tradeViewerModel);
}

// Render trading grids
function renderTradingGrids() {
    // Render player's inventory
    const playerSlots = document.querySelectorAll('#playerTradingGrid .trading-slot');
    playerSlots.forEach((slot, index) => {
        slot.innerHTML = '';
        slot.classList.add('empty');
        slot.removeAttribute('draggable');

        const slotData = playerInventory.slots[index];
        if (slotData && slotData.itemId) {
            const item = ITEM_TYPES[slotData.itemId];
            if (item) {
                slot.classList.remove('empty');
                slot.setAttribute('draggable', 'true');
                renderItemInSlot(slot, item, slotData.quantity);
            }
        }
    });

    // Render merchant's inventory
    if (currentMerchant && currentMerchant.inventory) {
        const merchantSlots = document.querySelectorAll('#merchantTradingGrid .trading-slot');
        merchantSlots.forEach((slot, index) => {
            slot.innerHTML = '';
            slot.classList.add('empty');
            slot.removeAttribute('draggable');

            const slotData = currentMerchant.inventory[index];
            if (slotData && slotData.itemId) {
                const item = ITEM_TYPES[slotData.itemId];
                if (item) {
                    slot.classList.remove('empty');
                    slot.setAttribute('draggable', 'true');
                    renderItemInSlot(slot, item, slotData.quantity);
                }
            }
        });
    }

    // Render offer slots
    renderOfferSlots();

    // Update trade value
    updateTradeValue();
}

// Render offer slots
function renderOfferSlots() {
    // Render player offer slots
    const playerOfferSlots = document.querySelectorAll('#playerOfferSlots .trade-slot');
    playerOfferSlots.forEach((slot, index) => {
        slot.innerHTML = '';
        slot.classList.add('empty');
        slot.removeAttribute('draggable');

        if (playerOfferItems[index]) {
            const item = ITEM_TYPES[playerOfferItems[index].itemId];
            if (item) {
                slot.classList.remove('empty');
                slot.setAttribute('draggable', 'true');
                renderItemInSlot(slot, item, playerOfferItems[index].quantity);
            }
        }
    });

    // Render merchant offer slots
    const merchantOfferSlots = document.querySelectorAll('#merchantOfferSlots .trade-slot');
    merchantOfferSlots.forEach((slot, index) => {
        slot.innerHTML = '';
        slot.classList.add('empty');
        slot.removeAttribute('draggable');

        if (merchantOfferItems[index]) {
            const item = ITEM_TYPES[merchantOfferItems[index].itemId];
            if (item) {
                slot.classList.remove('empty');
                slot.setAttribute('draggable', 'true');
                renderItemInSlot(slot, item, merchantOfferItems[index].quantity);
            }
        }
    });
}

// Render item in a slot
function renderItemInSlot(slot, item, quantity) {
    const icon = document.createElement('div');
    icon.className = 'item-icon';
    icon.style.borderRadius = '5px';
    icon.style.width = '80%';
    icon.style.height = '80%';
    icon.style.backgroundSize = 'cover';
    icon.style.backgroundPosition = 'center';
    icon.style.pointerEvents = 'none';

    // Use placeholder with category color
    icon.style.background = getCategoryColor(item.category);
    icon.textContent = item.name.substring(0, 2).toUpperCase();
    icon.style.display = 'flex';
    icon.style.alignItems = 'center';
    icon.style.justifyContent = 'center';
    icon.style.fontSize = '12px';
    icon.style.fontWeight = 'bold';
    icon.style.color = '#000';

    slot.appendChild(icon);

    // Add quantity badge if more than 1
    if (item.stackable && quantity > 1) {
        const quantityBadge = document.createElement('div');
        quantityBadge.className = 'item-quantity';
        quantityBadge.textContent = quantity;
        quantityBadge.style.pointerEvents = 'none';
        slot.appendChild(quantityBadge);
    }
}

// Handle drag start for trading
function handleTradeDragStart(e) {
    const slot = e.target;
    if (slot.classList.contains('empty')) {
        e.preventDefault();
        return;
    }

    const source = slot.getAttribute('data-source');
    const index = parseInt(slot.getAttribute('data-slot-index'));

    let itemData = null;

    if (source === 'player') {
        itemData = playerInventory.slots[index];
    } else if (source === 'merchant' && currentMerchant) {
        itemData = currentMerchant.inventory[index];
    } else if (source === 'playerOffer') {
        itemData = playerOfferItems[index];
    } else if (source === 'merchantOffer') {
        itemData = merchantOfferItems[index];
    }

    if (!itemData) {
        e.preventDefault();
        return;
    }

    draggedTradeItem = { source, index, itemData };
    slot.classList.add('dragging');

    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', slot.innerHTML);
}

// Handle drag end
function handleTradeDragEnd(e) {
    const slot = e.target;
    slot.classList.remove('dragging');
    draggedTradeItem = null;

    // Remove drag-over class from all slots
    document.querySelectorAll('.trading-slot, .trade-slot').forEach(s => {
        s.classList.remove('drag-over');
    });
}

// Handle drag over
function handleTradeDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }

    const slot = e.target.closest('.trading-slot, .trade-slot');
    if (slot) {
        slot.classList.add('drag-over');
    }

    e.dataTransfer.dropEffect = 'move';
    return false;
}

// Handle drag leave
function handleTradeDragLeave(e) {
    const slot = e.target.closest('.trading-slot, .trade-slot');
    if (slot) {
        slot.classList.remove('drag-over');
    }
}

// Handle drop
function handleTradeDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }

    const targetSlot = e.target.closest('.trading-slot, .trade-slot');
    if (!targetSlot || !draggedTradeItem) return;

    targetSlot.classList.remove('drag-over');

    const targetSource = targetSlot.getAttribute('data-source');
    const targetIndex = parseInt(targetSlot.getAttribute('data-slot-index'));

    // Handle different drop scenarios
    if (targetSource === 'playerOffer' || targetSource === 'merchantOffer') {
        // Dropping into offer slots
        addToOfferSlot(targetSource, targetIndex, draggedTradeItem);
    } else if (draggedTradeItem.source === 'playerOffer' || draggedTradeItem.source === 'merchantOffer') {
        // Removing from offer slots
        removeFromOfferSlot(draggedTradeItem.source, draggedTradeItem.index);
    }

    renderTradingGrids();

    return false;
}

// Add item to offer slot
function addToOfferSlot(targetSource, targetIndex, draggedItem) {
    // Can only add from player inventory to player offer, or merchant inventory to merchant offer
    if (targetSource === 'playerOffer' && draggedItem.source === 'player') {
        playerOfferItems[targetIndex] = { ...draggedItem.itemData };
    } else if (targetSource === 'merchantOffer' && draggedItem.source === 'merchant') {
        merchantOfferItems[targetIndex] = { ...draggedItem.itemData };
    }
}

// Remove item from offer slot
function removeFromOfferSlot(source, index) {
    if (source === 'playerOffer') {
        playerOfferItems[index] = null;
    } else if (source === 'merchantOffer') {
        merchantOfferItems[index] = null;
    }
}

// Handle slot hover to preview items
function handleTradeSlotHover(e) {
    const slot = e.target.closest('.trading-slot, .trade-slot');
    if (!slot || slot.classList.contains('empty')) {
        return;
    }

    const source = slot.getAttribute('data-source');
    const index = parseInt(slot.getAttribute('data-slot-index'));

    let itemData = null;

    if (source === 'player') {
        itemData = playerInventory.slots[index];
    } else if (source === 'merchant' && currentMerchant) {
        itemData = currentMerchant.inventory[index];
    } else if (source === 'playerOffer') {
        itemData = playerOfferItems[index];
    } else if (source === 'merchantOffer') {
        itemData = merchantOfferItems[index];
    }

    if (itemData && itemData.itemId) {
        const item = ITEM_TYPES[itemData.itemId];
        if (item) {
            updateTradeModelViewer(item);
        }
    }
}

// Update trade value display
function updateTradeValue() {
    // Calculate total value of player's offered items
    let playerOfferValue = 0;
    playerOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            const item = ITEM_TYPES[itemData.itemId];
            if (item) {
                playerOfferValue += item.value * itemData.quantity;
            }
        }
    });

    // Calculate total value of merchant's offered items
    let merchantOfferValue = 0;
    merchantOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            const item = ITEM_TYPES[itemData.itemId];
            if (item) {
                merchantOfferValue += item.value * itemData.quantity;
            }
        }
    });

    // Net balance: positive means player owes credits, negative means player receives credits
    const netBalance = playerOfferValue - merchantOfferValue;

    const valueElement = document.getElementById('tradeValueAmount');
    const arrowElement = document.getElementById('tradeValueArrow');
    const numberElement = document.getElementById('tradeValueNumber');

    // Update display
    if (netBalance > 0) {
        // Player needs to pay additional credits
        valueElement.className = 'trade-value-amount loss';
        arrowElement.textContent = '↑';
        numberElement.textContent = Math.abs(netBalance);
        document.getElementById('confirmTradeBtn').disabled = (playerOfferItems.every(i => i === null) && merchantOfferItems.every(i => i === null)) || (playerShip.credits < netBalance);
    } else if (netBalance < 0) {
        // Player receives credits
        valueElement.className = 'trade-value-amount profit';
        arrowElement.textContent = '↓';
        numberElement.textContent = Math.abs(netBalance);
        document.getElementById('confirmTradeBtn').disabled = playerOfferItems.every(i => i === null) && merchantOfferItems.every(i => i === null);
    } else {
        // Equal trade
        valueElement.className = 'trade-value-amount neutral';
        arrowElement.textContent = '=';
        numberElement.textContent = '0';
        document.getElementById('confirmTradeBtn').disabled = playerOfferItems.every(i => i === null) && merchantOfferItems.every(i => i === null);
    }
}

// Setup event listeners
function setupTradingEventListeners() {
    document.getElementById('closeTradingPanel').addEventListener('click', closeTrading);
    document.getElementById('confirmTradeBtn').addEventListener('click', confirmTrade);
}

// Open trading with a merchant
function openTrading(merchant) {
    currentMerchant = merchant;
    isTradingOpen = true;

    // Clear offer slots
    playerOfferItems = [null, null, null, null, null];
    merchantOfferItems = [null, null, null, null, null];

    // Update UI
    const panel = document.getElementById('tradingPanel');
    panel.classList.add('visible');

    document.getElementById('merchantName').textContent = merchant.name || 'Unknown Trader';
    document.getElementById('playerTradingCredits').textContent = playerShip.credits || 1000;

    // Exit pointer lock
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }

    // Render grids
    renderTradingGrids();
}

// Close trading
function closeTrading() {
    isTradingOpen = false;
    currentMerchant = null;

    const panel = document.getElementById('tradingPanel');
    panel.classList.remove('visible');

    // Clear offer slots
    playerOfferItems = [null, null, null, null, null];
    merchantOfferItems = [null, null, null, null, null];

    // Remove model from viewer
    if (tradeViewerModel) {
        tradeViewerScene.remove(tradeViewerModel);
        tradeViewerModel = null;
    }
}

// Confirm trade
function confirmTrade() {
    if (!currentMerchant) return;

    // Calculate trade values
    let playerOfferValue = 0;
    playerOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            const item = ITEM_TYPES[itemData.itemId];
            if (item) {
                playerOfferValue += item.value * itemData.quantity;
            }
        }
    });

    let merchantOfferValue = 0;
    merchantOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            const item = ITEM_TYPES[itemData.itemId];
            if (item) {
                merchantOfferValue += item.value * itemData.quantity;
            }
        }
    });

    const netBalance = playerOfferValue - merchantOfferValue;

    // Check if player has enough credits
    if (netBalance > 0 && playerShip.credits < netBalance) {
        alert('Insufficient credits for this trade!');
        return;
    }

    // Remove items from player inventory
    playerOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            removeItemFromInventory(itemData.itemId, itemData.quantity);
        }
    });

    // Add items to player inventory from merchant
    merchantOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            addItemToInventory(itemData.itemId, itemData.quantity);
        }
    });

    // Remove items from merchant inventory
    merchantOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            // Find and remove from merchant
            const merchantIndex = currentMerchant.inventory.findIndex(
                slot => slot && slot.itemId === itemData.itemId
            );
            if (merchantIndex !== -1) {
                const merchantSlot = currentMerchant.inventory[merchantIndex];
                merchantSlot.quantity -= itemData.quantity;
                if (merchantSlot.quantity <= 0) {
                    currentMerchant.inventory[merchantIndex] = null;
                }
            }
        }
    });

    // Add items to merchant inventory from player
    playerOfferItems.forEach(itemData => {
        if (itemData && itemData.itemId) {
            // Try to stack first
            const existingSlot = currentMerchant.inventory.find(
                slot => slot && slot.itemId === itemData.itemId
            );
            if (existingSlot) {
                existingSlot.quantity += itemData.quantity;
            } else {
                // Find empty slot
                const emptyIndex = currentMerchant.inventory.findIndex(slot => !slot);
                if (emptyIndex !== -1) {
                    currentMerchant.inventory[emptyIndex] = { ...itemData };
                }
            }
        }
    });

    // Update credits
    playerShip.credits -= netBalance;

    console.log(`Trade completed! Net balance: ${netBalance} credits`);

    // Clear offer slots
    playerOfferItems = [null, null, null, null, null];
    merchantOfferItems = [null, null, null, null, null];

    // Re-render
    renderTradingGrids();
    document.getElementById('playerTradingCredits').textContent = playerShip.credits;
}

// Get trading status
function getTradingStatus() {
    return isTradingOpen;
}

// Show merchant interaction menu
function showMerchantMenu(merchantShip) {
    if (!merchantShip || !merchantShip.userData.isMerchant) return;

    // Simple confirmation dialog for now - in future could be a custom menu
    const merchantName = merchantShip.userData.name;
    const confirmed = confirm(`${merchantName} is hailing you.\n\nWould you like to trade?`);

    if (confirmed) {
        openTrading(merchantShip.userData);
    }
}
