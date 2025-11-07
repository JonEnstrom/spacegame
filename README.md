# Space Explorer - Expanded Universe

A 3D space exploration game built with Three.js, featuring multiple solar systems, planets, trade ships, and orbital mechanics.

## File Structure

```
space-game/
├── index.html          # Main HTML file with game structure
├── style.css          # All game styles and UI styling
└── js/                # JavaScript modules
    ├── main.js        # Scene setup, initialization, and animation loop
    ├── celestial.js   # Planet, sun, solar system, and starfield creation
    ├── ships.js       # Trade ship models and orbital behavior
    ├── orbit.js       # Orbit mechanics and planet interaction
    ├── movement.js    # Camera movement and physics
    ├── controls.js    # Keyboard and mouse input handling
    ├── ui.js          # HUD updates and panel management
    └── utils.js       # Utility functions (resource/ship generation)
```

## Module Breakdown

### main.js
- Initializes the Three.js scene, camera, and renderer
- Sets up all solar systems and lighting
- Contains the main animation loop
- Coordinates all other modules

### celestial.js
- Creates the starfield background
- Generates planets with random properties
- Creates suns with point lights
- Builds complete solar systems
- Handles planet rotation and sun pulsing effects
- Determines which solar system the player is in

### ships.js
- Creates detailed 3D trade ship models
- Manages ship orbital paths around planets
- Updates ship positions and orientations

### orbit.js
- Detects nearby planets for orbit prompt
- Handles entering orbit smoothly
- Maintains orbital camera movement
- Manages planet highlighting and targeting
- Provides raycasting for planet selection

### movement.js
- Handles WASD thrust and strafe controls
- Applies physics (friction, max speed)
- Updates camera position and rotation
- Provides smooth rotation interpolation

### controls.js
- Sets up keyboard event listeners
- Manages mouse lock/unlock
- Handles orbit entry (O key)
- Processes mouse movement for camera rotation
- Manages click events for planet interaction

### ui.js
- Updates HUD with speed, position, system info
- Shows/hides planet information panels
- Displays resource data and orbiting ships
- Manages panel open/close state

### utils.js
- Generates random planet resources
- Creates random ship data (names, cargo, origins)

## Controls

- **Click** - Lock/unlock mouse control
- **W/S** - Increase/decrease forward thrust
- **A/D** - Strafe left/right
- **Space** - Move up
- **Shift** - Move down
- **Mouse** - Look around (when locked)
- **O** - Enter orbit (when near a planet)
- **Left Click** - Open planet info panel (when targeting)
- **ESC** - Unlock mouse

## Features

- Multiple solar systems to explore (Sol, Proxima, Centauri, Sirius)
- Procedurally generated planet resources
- Trade ships with cargo information
- Smooth orbital camera mechanics
- Planet targeting and information display
- Dynamic HUD with real-time stats
- 15,000 star background
- Atmospheric lighting from suns

## Running the Game

Simply open `index.html` in a modern web browser. The game loads Three.js from a CDN and all modules are loaded in the correct order.

## Dependencies

- Three.js r128 (loaded via CDN)

## Notes

- All JavaScript modules use global scope for cross-module communication
- Files are loaded in a specific order in `index.html` to ensure dependencies are met
- The game uses pointer lock API for mouse control
- The cockpit overlay references `cockpit2.png` (optional background image)