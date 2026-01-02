// inventory.js
// Inventory UI and management system

let isInventoryOpen = false;
let selectedSlotIndex = null;
let itemViewerScene = null;
let itemViewerCamera = null;
let itemViewerRenderer = null;
let itemViewerModel = null;
let fbxLoader = null;
let loadedModels = {}; // Cache for loaded models
let loadedIcons = {}; // Cache for loaded icons
let draggedSlotIndex = null; // Track which slot is being dragged

// Initialize inventory system
function initializeInventorySystem() {
    initializePlayerInventory();
    setupInventoryUI();
    setupInventoryEventListeners();
}

// Setup inventory UI elements
function setupInventoryUI() {
    const grid = document.getElementById('inventoryGrid');
    grid.innerHTML = '';

    // Create 20 slots (4x5 grid)
    for (let i = 0; i < playerInventory.maxSlots; i++) {
        const slot = document.createElement('div');
        slot.className = 'inventory-slot empty';
        slot.setAttribute('data-slot-index', i);
        slot.addEventListener('click', () => selectInventorySlot(i));

        // Add drag and drop event listeners
        slot.addEventListener('dragstart', handleDragStart);
        slot.addEventListener('dragend', handleDragEnd);
        slot.addEventListener('dragover', handleDragOver);
        slot.addEventListener('dragleave', handleDragLeave);
        slot.addEventListener('drop', handleDrop);

        grid.appendChild(slot);
    }

    // Initialize 3D viewer
    initialize3DViewer();

    // Render initial inventory
    renderInventory();
}

// Render inventory grid
function renderInventory() {
    const slots = document.querySelectorAll('.inventory-slot');

    // Clear all slots
    slots.forEach(slot => {
        slot.innerHTML = '';
        slot.classList.add('empty');
        slot.classList.remove('selected');
    });

    // Fill slots with items
    playerInventory.slots.forEach((slotData, index) => {
        if (!slotData || !slotData.itemId) return;

        const item = ITEM_TYPES[slotData.itemId];
        if (!item) return;

        const slot = slots[index];
        slot.classList.remove('empty');
        slot.setAttribute('draggable', 'true');

        // Try to load actual icon, fallback to placeholder
        const icon = document.createElement('div');
        icon.className = 'item-icon';
        icon.style.borderRadius = '5px';
        icon.style.width = '100%';
        icon.style.height = '100%';
        icon.style.backgroundSize = 'cover';
        icon.style.backgroundPosition = 'center';

        // Check if icon is already loaded
        if (loadedIcons[item.id]) {
            icon.style.backgroundImage = `url('${item.icon}')`;
        } else {
            // Try to load the icon
            const img = new Image();
            img.onload = () => {
                loadedIcons[item.id] = true;
                icon.style.backgroundImage = `url('${item.icon}')`;
            };
            img.onerror = () => {
                // Fallback to colored placeholder
                loadedIcons[item.id] = false;
                icon.style.background = getCategoryColor(item.category);
                icon.textContent = item.name.substring(0, 2).toUpperCase();
                icon.style.display = 'flex';
                icon.style.alignItems = 'center';
                icon.style.justifyContent = 'center';
                icon.style.fontSize = '14px';
                icon.style.fontWeight = 'bold';
                icon.style.color = '#000';
            };
            img.src = item.icon;

            // Show placeholder while loading
            icon.style.background = getCategoryColor(item.category);
            icon.textContent = item.name.substring(0, 2).toUpperCase();
            icon.style.display = 'flex';
            icon.style.alignItems = 'center';
            icon.style.justifyContent = 'center';
            icon.style.fontSize = '14px';
            icon.style.fontWeight = 'bold';
            icon.style.color = '#000';
        }

        slot.appendChild(icon);

        // Add quantity badge if stackable and more than 1
        if (item.stackable && slotData.quantity > 1) {
            const quantityBadge = document.createElement('div');
            quantityBadge.className = 'item-quantity';
            quantityBadge.textContent = slotData.quantity;
            slot.appendChild(quantityBadge);
        }
    });

    // Update cargo display
    document.getElementById('invCargo').textContent = playerInventory.usedCargoSpace;
    document.getElementById('invMaxCargo').textContent = playerShip.maxCargo;

    // Restore selection if any
    if (selectedSlotIndex !== null && selectedSlotIndex < slots.length) {
        slots[selectedSlotIndex].classList.add('selected');
    }
}

// Get category color for visual identification
function getCategoryColor(category) {
    switch(category) {
        case ITEM_CATEGORIES.RESOURCE: return '#8B4513';
        case ITEM_CATEGORIES.FUEL: return '#FF6600';
        case ITEM_CATEGORIES.WEAPON: return '#FF0000';
        case ITEM_CATEGORIES.COMPONENT: return '#0088FF';
        case ITEM_CATEGORIES.CARGO: return '#00AA00';
        case ITEM_CATEGORIES.CONSUMABLE: return '#AA00AA';
        default: return '#666666';
    }
}

// Select inventory slot
function selectInventorySlot(slotIndex) {
    const slots = document.querySelectorAll('.inventory-slot');
    const slot = slots[slotIndex];

    if (slot.classList.contains('empty')) {
        return;
    }

    // Deselect previous
    slots.forEach(s => s.classList.remove('selected'));

    // Select new
    selectedSlotIndex = slotIndex;
    slot.classList.add('selected');

    // Update item viewer
    const slotData = playerInventory.slots[slotIndex];
    if (slotData) {
        updateItemViewer(slotData);
    }
}

// Update item viewer panel
function updateItemViewer(slotData) {
    const item = ITEM_TYPES[slotData.itemId];
    if (!item) return;

    // Hide "no selection" message
    const noSelectionDiv = document.querySelector('.no-selection');
    if (noSelectionDiv) {
        noSelectionDiv.style.display = 'none';
    }

    // Update text info
    document.getElementById('itemInfoName').textContent = item.name;
    document.getElementById('itemInfoCategory').textContent = item.category;
    document.getElementById('itemInfoDescription').textContent = item.description;
    document.getElementById('itemInfoSize').textContent = `${item.size} units`;
    document.getElementById('itemInfoWeight').textContent = `${item.weight} kg`;
    document.getElementById('itemInfoValue').textContent = `${item.value} credits`;
    document.getElementById('itemInfoQuantity').textContent = slotData.quantity;

    // Enable/disable action buttons
    const useBtn = document.getElementById('useItemBtn');
    const dropBtn = document.getElementById('dropItemBtn');

    useBtn.disabled = false;
    dropBtn.disabled = false;

    // Update 3D model viewer
    update3DModel(item);
}

// Initialize 3D viewer for items
function initialize3DViewer() {
    const viewerContainer = document.getElementById('itemModelViewer');
    const width = viewerContainer.clientWidth || 400;
    const height = viewerContainer.clientHeight || 300;

    // Create scene
    itemViewerScene = new THREE.Scene();
    itemViewerScene.background = null;

    // Create camera with better FOV
    itemViewerCamera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    itemViewerCamera.position.set(0, 1, 4);
    itemViewerCamera.lookAt(0, 0, 0);

    // Create renderer
    itemViewerRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    itemViewerRenderer.setSize(width, height);
    itemViewerRenderer.setClearColor(0x000000, 0);
    viewerContainer.innerHTML = '';
    viewerContainer.appendChild(itemViewerRenderer.domElement);

    // Add lights for better model visibility
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    itemViewerScene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
    directionalLight.position.set(5, 5, 5);
    itemViewerScene.add(directionalLight);

    const directionalLight2 = new THREE.DirectionalLight(0x00ffff, 0.5);
    directionalLight2.position.set(-5, 3, -5);
    itemViewerScene.add(directionalLight2);

    const directionalLight3 = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight3.position.set(0, -5, 0);
    itemViewerScene.add(directionalLight3);

    // Initialize FBX loader
    if (typeof THREE.FBXLoader !== 'undefined') {
        fbxLoader = new THREE.FBXLoader();
        console.log('FBXLoader initialized');
    } else {
        console.warn('FBXLoader not available, will use placeholder geometry');
    }

    // Start animation loop
    animateItemViewer();
}

// Update 3D model in viewer
function update3DModel(item) {
    console.log('update3DModel called for item:', item.id);
    console.log('fbxLoader available:', !!fbxLoader);
    console.log('item.model path:', item.model);
    console.log('model already cached:', loadedModels.hasOwnProperty(item.id));

    // Remove existing model
    if (itemViewerModel) {
        itemViewerScene.remove(itemViewerModel);
        itemViewerModel = null;
    }

    // Try to load FBX model if available
    if (fbxLoader && item.model && !loadedModels.hasOwnProperty(item.id)) {
        console.log('Attempting to load FBX model:', item.model);
        fbxLoader.load(
            item.model,
            (fbxModel) => {
                console.log('FBX model loaded successfully:', item.model);

                // Scale and position the model appropriately
                const box = new THREE.Box3().setFromObject(fbxModel);
                const size = box.getSize(new THREE.Vector3());
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 2.0 / maxDim; // Scale to fit in view
                fbxModel.scale.setScalar(scale);

                // Center the model
                const center = box.getCenter(new THREE.Vector3());
                fbxModel.position.sub(center.multiplyScalar(scale));

                // Store the loaded model for caching
                loadedModels[item.id] = fbxModel.clone();

                // Remove placeholder if exists
                if (itemViewerModel) {
                    itemViewerScene.remove(itemViewerModel);
                }

                // Add the loaded model
                itemViewerModel = fbxModel;
                itemViewerScene.add(itemViewerModel);
            },
            (xhr) => {
                // Loading progress
                if (xhr.lengthComputable) {
                    const percentComplete = (xhr.loaded / xhr.total) * 100;
                    console.log('Loading model: ' + Math.round(percentComplete) + '%');
                }
            },
            (error) => {
                console.warn('Could not load FBX model:', item.model, error);
                loadedModels[item.id] = null; // Mark as failed
                createPlaceholderModel(item);
            }
        );

        // Show placeholder while loading
        createPlaceholderModel(item);
    } else if (loadedModels[item.id]) {
        // Use cached model
        console.log('Using cached model for:', item.id);
        itemViewerModel = loadedModels[item.id].clone();
        itemViewerScene.add(itemViewerModel);
    } else {
        // FBXLoader not available or model failed to load - use placeholder
        createPlaceholderModel(item);
    }
}

// Create placeholder geometry for items
function createPlaceholderModel(item) {
    let geometry;
    let material;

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

    material = new THREE.MeshStandardMaterial({
        color: getCategoryColor(item.category),
        metalness: 0.6,
        roughness: 0.4,
        emissive: getCategoryColor(item.category),
        emissiveIntensity: 0.2
    });

    if (itemViewerModel) {
        itemViewerScene.remove(itemViewerModel);
    }

    itemViewerModel = new THREE.Mesh(geometry, material);
    itemViewerScene.add(itemViewerModel);
}

// Animate 3D viewer (rotate model)
function animateItemViewer() {
    requestAnimationFrame(animateItemViewer);

    // Rotate model if present and inventory is open
    if (itemViewerModel && isInventoryOpen) {
        itemViewerModel.rotation.y += 0.01;
        itemViewerModel.rotation.x += 0.005;
    }

    // Always render when inventory is open
    if (itemViewerRenderer && itemViewerScene && itemViewerCamera) {
        if (isInventoryOpen) {
            itemViewerRenderer.render(itemViewerScene, itemViewerCamera);
        }
    }
}

// Setup event listeners
function setupInventoryEventListeners() {
    document.getElementById('closeInventoryPanel').addEventListener('click', closeInventory);
    document.getElementById('useItemBtn').addEventListener('click', useSelectedItem);
    document.getElementById('dropItemBtn').addEventListener('click', dropSelectedItem);
}

// Toggle inventory panel
function toggleInventory() {
    if (isInventoryOpen) {
        closeInventory();
    } else {
        openInventory();
    }
}

// Open inventory
function openInventory() {
    isInventoryOpen = true;
    const panel = document.getElementById('inventoryPanel');
    panel.classList.add('visible');

    // Exit pointer lock
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }

    // Refresh inventory display
    renderInventory();

    // Update credits display
    document.getElementById('playerCredits').textContent = playerShip.credits || 1000;
}

// Close inventory
function closeInventory() {
    isInventoryOpen = false;
    const panel = document.getElementById('inventoryPanel');
    panel.classList.remove('visible');

    selectedSlotIndex = null;

    // Reset item viewer
    const noSelectionDiv = document.querySelector('.no-selection');
    if (noSelectionDiv) {
        noSelectionDiv.style.display = 'flex';
    }

    document.getElementById('itemInfoName').textContent = '---';
    document.getElementById('itemInfoCategory').textContent = '---';
    document.getElementById('itemInfoDescription').textContent = 'No item selected';
    document.getElementById('itemInfoSize').textContent = '---';
    document.getElementById('itemInfoWeight').textContent = '---';
    document.getElementById('itemInfoValue').textContent = '---';
    document.getElementById('itemInfoQuantity').textContent = '---';

    document.getElementById('useItemBtn').disabled = true;
    document.getElementById('dropItemBtn').disabled = true;

    // Remove model from viewer
    if (itemViewerModel) {
        itemViewerScene.remove(itemViewerModel);
        itemViewerModel = null;
    }
}

// Use selected item
function useSelectedItem() {
    if (selectedSlotIndex === null) return;

    const slotData = playerInventory.slots[selectedSlotIndex];
    if (!slotData) return;

    const item = ITEM_TYPES[slotData.itemId];
    if (!item) return;

    // Handle item usage based on category
    switch(item.category) {
        case ITEM_CATEGORIES.FUEL:
            if (item.fuelRestore) {
                playerShip.currentFuel = Math.min(
                    playerShip.maxFuel,
                    playerShip.currentFuel + item.fuelRestore
                );
                console.log(`Used ${item.name}. Fuel restored: +${item.fuelRestore}`);
                removeItemFromInventory(slotData.itemId, 1);
                renderInventory();
                if (playerInventory.slots.length <= selectedSlotIndex ||
                    !playerInventory.slots[selectedSlotIndex]) {
                    selectedSlotIndex = null;
                    document.getElementById('useItemBtn').disabled = true;
                    document.getElementById('dropItemBtn').disabled = true;
                }
            }
            break;

        case ITEM_CATEGORIES.CONSUMABLE:
            console.log(`Used ${item.name}`);
            removeItemFromInventory(slotData.itemId, 1);
            renderInventory();
            if (playerInventory.slots.length <= selectedSlotIndex ||
                !playerInventory.slots[selectedSlotIndex]) {
                selectedSlotIndex = null;
                document.getElementById('useItemBtn').disabled = true;
                document.getElementById('dropItemBtn').disabled = true;
            }
            break;

        default:
            console.log(`Cannot use ${item.name} from inventory`);
    }
}

// Drop selected item
function dropSelectedItem() {
    if (selectedSlotIndex === null) return;

    const slotData = playerInventory.slots[selectedSlotIndex];
    if (!slotData) return;

    const item = ITEM_TYPES[slotData.itemId];
    if (confirm(`Drop ${item.name} (x${slotData.quantity})?`)) {
        removeItemFromInventory(slotData.itemId, slotData.quantity);
        selectedSlotIndex = null;
        renderInventory();
        console.log(`Dropped ${item.name}`);
    }
}

// Get inventory status
function getInventoryStatus() {
    return isInventoryOpen;
}

// Drag and Drop Handlers
function handleDragStart(e) {
    const slot = e.target;
    if (slot.classList.contains('empty')) {
        e.preventDefault();
        return;
    }

    draggedSlotIndex = parseInt(slot.getAttribute('data-slot-index'));
    slot.classList.add('dragging');

    // Set drag data
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', slot.innerHTML);
}

function handleDragEnd(e) {
    const slot = e.target;
    slot.classList.remove('dragging');
    draggedSlotIndex = null;

    // Remove drag-over class from all slots
    document.querySelectorAll('.inventory-slot').forEach(s => {
        s.classList.remove('drag-over');
    });
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }

    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    const slot = e.target.closest('.inventory-slot');
    if (slot && draggedSlotIndex !== null) {
        slot.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    const slot = e.target.closest('.inventory-slot');
    if (slot) {
        slot.classList.remove('drag-over');
    }
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }

    const targetSlot = e.target.closest('.inventory-slot');
    if (!targetSlot) return;

    targetSlot.classList.remove('drag-over');

    const targetIndex = parseInt(targetSlot.getAttribute('data-slot-index'));

    // Don't drop on self
    if (draggedSlotIndex === targetIndex) return;

    // Swap items
    swapInventoryItems(draggedSlotIndex, targetIndex);

    return false;
}

// Swap two inventory slots
function swapInventoryItems(fromIndex, toIndex) {
    // Get the slot data
    const fromSlot = playerInventory.slots[fromIndex];
    const toSlot = playerInventory.slots[toIndex];

    // Swap in the inventory array
    playerInventory.slots[fromIndex] = toSlot;
    playerInventory.slots[toIndex] = fromSlot;

    // Clear selection if one of the swapped slots was selected
    if (selectedSlotIndex === fromIndex) {
        selectedSlotIndex = toIndex;
    } else if (selectedSlotIndex === toIndex) {
        selectedSlotIndex = fromIndex;
    }

    // Re-render inventory
    renderInventory();

    console.log(`Swapped items between slot ${fromIndex} and slot ${toIndex}`);
}
