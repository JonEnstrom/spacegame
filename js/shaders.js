// shaders.js
// Enhanced custom GLSL shaders for space visuals

// ===== ENHANCED PLANET SHADER =====
// Creates planets with continents, oceans, clouds, ice caps, and realistic terrain
const planetVertexShader = `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec2 vUv;
    varying vec3 vViewPosition;
    
    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const planetFragmentShader = `
    uniform vec3 planetColor;
    uniform vec3 lightPosition;
    uniform float time;
    uniform vec3 atmosphereColor;
    uniform float atmosphereIntensity;
    
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec2 vUv;
    varying vec3 vViewPosition;
    
    // Enhanced noise functions
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }
    
    float noise(vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);
        
        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));
        
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }
    
    // Fractal Brownian Motion for complex terrain
    float fbm(vec2 st) {
        float value = 0.0;
        float amplitude = 1.5;
        float frequency = 1.0;
        
        for (int i = 0; i < 6; i++) {
            value += amplitude * noise(st * frequency);
            frequency *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }
    
    // Voronoi-like cell pattern for continents
    float voronoi(vec2 st) {
        vec2 i_st = floor(st);
        vec2 f_st = fract(st);
        
        float minDist = 3.0;
        
        for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
                vec2 neighbor = vec2(float(x), float(y));
                vec2 point = random(i_st + neighbor) * vec2(1.0);
                vec2 diff = neighbor + point - f_st;
                float dist = length(diff);
                minDist = min(minDist, dist);
            }
        }
        
        return minDist;
    }
    
    void main() {
        // Calculate lighting
        vec3 lightDir = normalize(lightPosition - vPosition);
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        
        // Diffuse lighting
        float diff = max(dot(normal, lightDir), 0.0);
        
        // Enhanced specular for water/ice reflections
        vec3 reflectDir = reflect(-lightDir, normal);
        float spec = pow(max(dot(viewDir, reflectDir), 0.0), 64.0);
        
        // Multi-scale terrain generation
        vec2 terrainCoord = vUv * 10.0;
        float continents = fbm(terrainCoord);
        float mountains = fbm(terrainCoord * 3.0) * 0.5;
        float details = fbm(terrainCoord * 8.0) * 0.25;
        
        // Combine terrain features
        float terrain = continents + mountains + details;
        terrain = smoothstep(0.3, 0.7, terrain);
        
        // Voronoi for tectonic/region variation
        float regions = voronoi(vUv * 10.0);
        
        // Cloud layer (animated)
        float clouds = fbm(vUv * 5.0 + time * 0.01);
        clouds += fbm(vUv * 10.0 - time * 0.015) * 0.5;
        clouds = smoothstep(0.4, 0.6, clouds);
        
        // Color palettes based on terrain
        vec3 oceanColor = planetColor * vec3(0.3, 0.5, 0.8);
        vec3 landColor = planetColor * vec3(0.8, 1.0, 0.7);
        vec3 mountainColor = planetColor * vec3(0.6, 0.5, 0.4);
        
        // Mix terrain colors
        vec3 surfaceColor = mix(oceanColor, landColor, terrain);
        surfaceColor = mix(surfaceColor, mountainColor, mountains * terrain);
        
        // Add regional variation
        surfaceColor *= (0.45 + regions * 0.7);
        
        // Add cloud layer
        vec3 cloudColor = vec3(1.0, 1.0, 1.0);
        surfaceColor = mix(surfaceColor, cloudColor, clouds * 0.9);
        
        // Polar ice caps
        float polarCap = smoothstep(0.8, 0.95, abs(vUv.y * 2.0 - 1.0));
        vec3 iceColor = vec3(0.9, 0.95, 1.0);
        surfaceColor = mix(surfaceColor, iceColor, polarCap);
        
        // Enhanced specular on water and ice
        float waterSpec = (1.0 - terrain) * spec * 0.8;
        float iceSpec = polarCap * spec * 0.6;
        vec3 specularColor = vec3(1.0) * (waterSpec + iceSpec);
        
        // Rim lighting for atmosphere
        float rim = 1.0 - max(dot(viewDir, normal), 0.0);
        rim = pow(rim, 2.0);
        vec3 atmosphereGlow = atmosphereColor * rim * atmosphereIntensity;
        
        // Ambient light with color variation
        vec3 ambient = surfaceColor * 0.2;
        
        // Combine lighting
        vec3 diffuse = surfaceColor * diff * 0.9;
        
        vec3 finalColor = ambient + diffuse + specularColor + atmosphereGlow;
        
        // Add atmospheric scattering in shadowed areas
        float shadow = 1.0 - diff;
        finalColor += atmosphereColor * shadow * 0.15;
        
        // Subtle color grading
        finalColor = pow(finalColor, vec3(0.95)); // Slight contrast boost
        
        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

// Create planet material
function createPlanetMaterial(color, atmosphereColor = null) {
    // If no atmosphere color provided, derive from planet color
    if (!atmosphereColor) {
        const c = new THREE.Color(color);
        atmosphereColor = new THREE.Color(
            Math.min(c.r + 0.2, 1.0),
            Math.min(c.g + 0.3, 1.0),
            Math.min(c.b + 0.4, 1.0)
        );
    }
    
    return new THREE.ShaderMaterial({
        vertexShader: planetVertexShader,
        fragmentShader: planetFragmentShader,
        uniforms: {
            planetColor: { value: new THREE.Color(color) },
            lightPosition: { value: new THREE.Vector3(0, 0, 0) }, // Will be updated
            time: { value: 0 },
            atmosphereColor: { value: atmosphereColor },
            atmosphereIntensity: { value: 1.0 }
        },
        lights: false
    });
}

// ===== SPECTACULARLY ENHANCED SUN SHADER =====
// Creates ultra-realistic sun with dramatic plasma simulation, visible solar flares, sunspots, and corona
const sunVertexShader = `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec2 vUv;
    varying vec3 vViewPosition;
    
    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const sunFragmentShader = `
    uniform vec3 sunColor;
    uniform vec3 coronaColor;
    uniform float time;
    uniform float intensity;
    
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec2 vUv;
    varying vec3 vViewPosition;
    
    // Enhanced noise functions
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }
    
    float noise(vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);
        
        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));
        
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }
    
    float fbm(vec2 st) {
        float value = 0.0;
        float amplitude = 0.5;
        float frequency = 2.0;
        
        for (int i = 0; i < 6; i++) {
            value += amplitude * noise(st * frequency);
            frequency *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }
    
    // Turbulence for plasma effects
    float turbulence(vec2 st) {
        float t = 0.0;
        float amplitude = 1.0;
        
        for (int i = 0; i < 5; i++) {
            t += abs(noise(st)) * amplitude;
            st *= 2.0;
            amplitude *= 0.5;
        }
        return t;
    }
    
    void main() {
        vec3 viewDir = normalize(vViewPosition);
        vec3 normal = normalize(vNormal);
        
        // DRAMATICALLY ENHANCED PLASMA SIMULATION
        // Use much larger scales and more dramatic movement
        vec2 plasmaCoord = vUv * 4.0; // Increased scale
        
        // Large convection cells - slower, more visible
        float plasma1 = fbm(plasmaCoord * 1.0 + vec2(time * 0.08, time * 0.05));
        
        // Medium solar granules - faster churn
        float plasma2 = fbm(plasmaCoord * 2.5 + vec2(-time * 0.12, time * 0.09));
        
        // Fine surface detail - rapid boiling
        float plasma3 = turbulence(plasmaCoord * 4.0 + vec2(time * 0.15, -time * 0.18));
        
        // Swirling vortex patterns
        float plasma4 = fbm(plasmaCoord * 1.5 + vec2(sin(time * 0.1) * 2.0, cos(time * 0.15) * 2.0));
        
        // Combine plasma layers with MORE CONTRAST
        float plasmaActivity = plasma1 * 0.4 + plasma2 * 0.3 + plasma3 * 0.2 + plasma4 * 0.1;
        
        // Map to high contrast range
        plasmaActivity = pow(plasmaActivity, 0.7); // Increase contrast
        
        // DRAMATIC SUNSPOTS (dark magnetic regions)
        float sunspots = fbm(vUv * 8.0 + time * 0.02);
        sunspots = smoothstep(0.65, 0.75, sunspots); // Create distinct dark spots
        sunspots *= 0.4; // Darkness amount
        
        // ENHANCED SOLAR FLARES (bright eruptions)
        vec2 flareCoord = vUv * 3.0;
        float flares = fbm(flareCoord + vec2(time * 0.15, time * 0.12));
        flares += fbm(flareCoord * 2.0 + vec2(-time * 0.2, time * 0.18)) * 0.5;
        
        // Make flares much brighter and more localized
        flares = pow(flares, 2.5);
        flares = smoothstep(0.5, 0.8, flares) * 3.0;
        
        // Solar prominences (arcs of plasma)
        float prominences = sin(vUv.x * 20.0 + time * 0.3) * cos(vUv.y * 15.0 - time * 0.25);
        prominences = smoothstep(0.7, 0.9, prominences) * 0.8;
        
        // Pulsing heartbeat of the sun
        float pulse = sin(time * 1.2) * 0.08 + 1.0;
        float slowPulse = sin(time * 0.4) * 0.12 + 1.0;
        
        // HIGHLY CONTRASTED COLOR ZONES
        // Much more dramatic color differences
        vec3 hotZones = vec3(1.2, 1.15, 0.95);      // Bright white-yellow (active regions)
        vec3 warmZones = vec3(1.1, 0.85, 0.35);     // Warm orange-yellow (normal)
        vec3 coolZones = vec3(0.95, 0.55, 0.15);    // Deep orange-red (cooler areas)
        vec3 darkSpots = vec3(0.3, 0.15, 0.05);     // Very dark (sunspots)
        
        // Temperature variation with STRONG contrast
        float temperature = plasmaActivity;
        
        // Create distinct temperature zones
        vec3 surfaceColor;
        if (temperature > 0.7) {
            surfaceColor = hotZones;
        } else if (temperature > 0.4) {
            surfaceColor = mix(warmZones, hotZones, (temperature - 0.4) / 0.3);
        } else {
            surfaceColor = mix(coolZones, warmZones, temperature / 0.4);
        }
        
        // Apply sunspots (dark regions)
        surfaceColor = mix(surfaceColor, darkSpots, sunspots);
        
        // Apply sun's base color with variation
        surfaceColor *= sunColor * (0.8 + plasmaActivity * 0.4);
        
        // Add BRIGHT solar flares
        vec3 flareColor = vec3(1.5, 1.4, 1.0) * flares;
        surfaceColor += flareColor;
        
        // Add prominences
        surfaceColor += vec3(1.2, 0.6, 0.3) * prominences;
        
        // Chromosphere (thin layer above photosphere) - more visible
        float rim = 1.0 - max(dot(viewDir, normal), 0.0);
        float chromosphere = pow(rim, 4.0); // Changed from 5.5 to 4.0 for more visibility
        vec3 chromosphereColor = vec3(1.2, 0.5, 0.2) * chromosphere * 1.5;
        
        // Corona (outer atmosphere) - MUCH brighter
        float corona = pow(rim, 2.5); // Changed from 3.0 to 2.5
        vec3 coronaGlow = coronaColor * corona * 5.0 * slowPulse; // Increased from 3.0 to 5.0
        
        // Coronal mass ejections (bright streamers)
        float cme = fbm(vec2(rim * 10.0 + time * 0.1, atan(vUv.y - 0.5, vUv.x - 0.5) * 5.0));
        cme = smoothstep(0.6, 0.85, cme) * pow(rim, 2.0);
        coronaGlow += vec3(1.3, 0.9, 0.5) * cme * 2.0;
        
        // Add lens flare effect at center - brighter
        float centerBrightness = pow(1.0 - rim, 3.5);
        vec3 coreLight = vec3(1.4, 1.3, 1.1) * centerBrightness * 1.5;
        
        // Combine all layers with proper blending
        vec3 finalColor = surfaceColor * pulse;
        finalColor += chromosphereColor;
        finalColor += coronaGlow;
        finalColor += coreLight;
        
        // Intense energy radiation
        finalColor *= intensity;
        
        // Bloom-like overbright effect - more dramatic
        finalColor += vec3(0.5, 0.4, 0.2) * plasmaActivity * intensity;
        
        // Add dynamic color shimmer
        float shimmer = sin(time * 2.5 + plasmaActivity * 15.0) * 0.12 + 1.0;
        finalColor *= shimmer;
        
        // Add random energy bursts
        float burst = smoothstep(0.75, 0.95, fbm(vUv * 12.0 + time * 0.25));
        finalColor += vec3(1.5, 1.2, 0.8) * burst * 0.5;
        
        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

// Create sun material
function createSunMaterial(color = 0xffff00, intensity = 2.5) {
    const sunColor = new THREE.Color(color);
    const coronaColor = new THREE.Color(0xffaa44);
    
    return new THREE.ShaderMaterial({
        vertexShader: sunVertexShader,
        fragmentShader: sunFragmentShader,
        uniforms: {
            sunColor: { value: sunColor },
            coronaColor: { value: coronaColor },
            time: { value: 0 },
            intensity: { value: intensity }
        },
        lights: false
    });
}

// ===== GAS RING SHADER =====
// Creates realistic planetary rings with particle bands, gaps, and transparency
const ringVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;
    
    void main() {
        vUv = uv;
        vPosition = position;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const ringFragmentShader = `
    uniform vec3 ringColor;
    uniform float time;
    uniform float innerRadius;
    uniform float outerRadius;
    
    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;
    
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }
    
    float noise(vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);
        
        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));
        
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }
    
    void main() {
        // Calculate distance from center
        vec2 center = vec2(0.5, 0.5);
        float dist = length(vUv - center) * 2.0;
        
        // Normalize to ring bounds
        float ringDist = (dist - innerRadius) / (outerRadius - innerRadius);
        
        // Discard pixels outside ring
        if (ringDist < 0.0 || ringDist > 1.0) discard;
        
        // Create multiple bands with Cassini Division-like gaps
        float bands = sin(ringDist * 40.0 + time * 0.1) * 0.5 + 0.5;
        bands += sin(ringDist * 80.0 - time * 0.15) * 0.25;
        bands += sin(ringDist * 160.0) * 0.125;
        
        // Create major gaps (like Cassini Division)
        float gap1 = smoothstep(0.4, 0.42, ringDist) * (1.0 - smoothstep(0.42, 0.44, ringDist));
        float gap2 = smoothstep(0.65, 0.67, ringDist) * (1.0 - smoothstep(0.67, 0.69, ringDist));
        float gaps = 1.0 - (gap1 + gap2) * 0.9;
        
        // Particle density variation
        float particles = noise(vec2(ringDist * 50.0, time * 0.02));
        particles += noise(vec2(ringDist * 100.0, atan(vUv.y - 0.5, vUv.x - 0.5) * 10.0)) * 0.5;
        
        // Clumping and streaming patterns
        float angle = atan(vUv.y - 0.5, vUv.x - 0.5);
        float streams = sin(angle * 20.0 + ringDist * 30.0 + time * 0.05) * 0.5 + 0.5;
        
        // Edge fade
        float innerFade = smoothstep(0.0, 0.1, ringDist);
        float outerFade = smoothstep(1.0, 0.9, ringDist);
        float edgeFade = innerFade * outerFade;
        
        // Combine all effects
        float density = bands * gaps * particles * streams * edgeFade;
        density = clamp(density, 0.0, 1.0);
        
        // Color variation based on distance (inner rings often redder/browner)
        vec3 innerTint = vec3(0.8, 0.6, 0.5);
        vec3 outerTint = vec3(0.9, 0.85, 0.8);
        vec3 color = mix(innerTint, outerTint, ringDist);
        color *= ringColor;
        
        // Shadow from planet (simple approximation)
        float shadow = smoothstep(0.45, 0.55, vUv.x);
        color *= 0.3 + shadow * 0.7;
        
        // Final opacity based on density and angle
        float viewAngle = abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
        float angleOpacity = smoothstep(0.1, 0.8, viewAngle);
        
        float finalOpacity = density * angleOpacity;
        
        gl_FragColor = vec4(color, finalOpacity);
    }
`;

// Create ring material
function createRingMaterial(color = 0xccaa88, innerRadius = 0.5, outerRadius = 1.0) {
    return new THREE.ShaderMaterial({
        vertexShader: ringVertexShader,
        fragmentShader: ringFragmentShader,
        uniforms: {
            ringColor: { value: new THREE.Color(color) },
            time: { value: 0 },
            innerRadius: { value: innerRadius },
            outerRadius: { value: outerRadius }
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending
    });
}

// ===== ENHANCED STARFIELD SHADER =====
// Creates twinkling stars with depth and variation
const starfieldVertexShader = `
    attribute float size;
    attribute float alpha;
    
    varying float vAlpha;
    
    void main() {
        vAlpha = alpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * (1800.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const starfieldFragmentShader = `
    uniform float time;
    
    varying float vAlpha;
    
    void main() {
        // Circular point shape
        vec2 center = gl_PointCoord - vec2(0.5);
        float dist = length(center);
        
        if (dist > 0.5) discard;
        
        // Soft edge
        float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
        
        // Twinkling effect
        float twinkle = sin(time * 3.0 + vAlpha * 100.0) * 0.3 + 0.7;
        
        // Color variation (most white, some blue/yellow tint)
        vec3 color = vec3(1.0, 0.95 + sin(vAlpha * 10.0) * 0.05, 0.9 + cos(vAlpha * 15.0) * 0.1);
        
        gl_FragColor = vec4(color, alpha * vAlpha * twinkle);
    }
`;

// Create enhanced starfield
function createEnhancedStarfield() {
    const starsGeometry = new THREE.BufferGeometry();
    
    const positions = [];
    const sizes = [];
    const alphas = [];
    
    for (let i = 0; i < 15000; i++) {
        const x = (Math.random() - 0.5) * 8000;
        const y = (Math.random() - 0.5) * 8000;
        const z = (Math.random() - 0.5) * 8000;
        positions.push(x, y, z);
        
        // Varied star sizes
        sizes.push(Math.random() * 2.0 + 0.5);
        
        // Varied brightness
        alphas.push(Math.random() * 0.6 + 0.4);
    }
    
    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    starsGeometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
    starsGeometry.setAttribute('alpha', new THREE.Float32BufferAttribute(alphas, 1));
    
    const starsMaterial = new THREE.ShaderMaterial({
        vertexShader: starfieldVertexShader,
        fragmentShader: starfieldFragmentShader,
        uniforms: {
            time: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    
    return new THREE.Points(starsGeometry, starsMaterial);
}

// ===== ENHANCED ATMOSPHERE GLOW (SEPARATE MESH) =====
// Creates an outer glow layer for planets with hazy, wavy effects
function createAtmosphereGlow(radius, color) {
    const geometry = new THREE.SphereGeometry(radius * 1.05, 64, 64);
    
    const atmosphereVertexShader = `
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec2 vUv;
        varying vec3 vViewPosition;
        
        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vPosition = position;
            
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPosition = -mvPosition.xyz;
            
            gl_Position = projectionMatrix * mvPosition;
        }
    `;
    
    const atmosphereFragmentShader = `
        uniform vec3 glowColor;
        uniform float intensity;
        uniform float time;
        
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying vec2 vUv;
        varying vec3 vViewPosition;
        
        // Noise functions for atmospheric turbulence
        float random(vec2 st) {
            return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
        }
        
        float noise(vec2 st) {
            vec2 i = floor(st);
            vec2 f = fract(st);
            
            float a = random(i);
            float b = random(i + vec2(1.0, 0.0));
            float c = random(i + vec2(0.0, 1.0));
            float d = random(i + vec2(1.0, 1.0));
            
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
        }
        
        // Fractal Brownian Motion for cloud-like atmosphere
        float fbm(vec2 st) {
            float value = 0.0;
            float amplitude = 0.5;
            float frequency = 2.0;
            
            for (int i = 0; i < 5; i++) {
                value += amplitude * noise(st * frequency);
                frequency *= 2.0;
                amplitude *= 0.5;
            }
            return value;
        }
        
        // Turbulence for wavy distortions
        float turbulence(vec2 st) {
            float t = 0.0;
            float amplitude = 1.0;
            
            for (int i = 0; i < 4; i++) {
                t += abs(noise(st)) * amplitude;
                st *= 2.0;
                amplitude *= 0.5;
            }
            return t;
        }
        
        void main() {
            vec3 viewDir = normalize(vViewPosition);
            vec3 normal = normalize(vNormal);
            
            // Base rim lighting
            float rim = 1.0 - max(dot(viewDir, normal), 0.0);
            rim = pow(rim, 2.5);
            
            // Create flowing atmospheric patterns
            vec2 flowCoord = vUv * 8.0;
            
            // Multiple layers of atmosphere with different flow speeds
            float flow1 = fbm(flowCoord + time * 0.02);
            float flow2 = fbm(flowCoord * 1.5 - vec2(time * 0.015, time * 0.025));
            float flow3 = fbm(flowCoord * 2.5 + vec2(time * 0.01, -time * 0.03));
            
            // Combine flows for complex atmospheric motion
            float atmosphericDensity = flow1 * 0.4 + flow2 * 0.35 + flow3 * 0.25;
            
            // Add turbulent wisps and swirls
            float turbulent = turbulence(vUv * 12.0 + time * 0.03);
            atmosphericDensity += turbulent * 0.3;
            
            // Create wavy distortions using sine waves
            float waves = sin(vUv.x * 20.0 + time * 0.5) * 0.5 + 0.5;
            waves += sin(vUv.y * 15.0 - time * 0.4) * 0.3;
            waves *= 0.2;
            
            // Add polar vortex effects (stronger at poles)
            float polarEffect = abs(vUv.y * 2.0 - 1.0);
            polarEffect = pow(polarEffect, 2.0);
            float vortex = fbm(vec2(vUv.x * 30.0 + time * 0.1, polarEffect * 10.0));
            atmosphericDensity += vortex * polarEffect * 0.4;
            
            // Normalize and smooth
            atmosphericDensity = smoothstep(0.2, 0.8, atmosphericDensity);
            
            // Add breathing/pulsing effect
            float pulse = sin(time * 0.8) * 0.15 + 0.85;
            
            // Modulate rim with atmospheric density
            float finalRim = rim * (0.5 + atmosphericDensity * 0.5) * pulse;
            
            // Color variation based on density (thicker = slightly different hue)
            vec3 denseColor = glowColor * 1.1;
            vec3 thinColor = glowColor * vec3(0.9, 1.0, 1.1);
            vec3 finalColor = mix(thinColor, denseColor, atmosphericDensity);
            
            // Add shimmer effect
            float shimmer = sin(time * 2.0 + atmosphericDensity * 10.0) * 0.1 + 0.9;
            finalColor *= shimmer;
            
            // Apply intensity
            finalColor *= intensity;
            
            // Calculate final alpha with atmospheric variation
            float baseAlpha = finalRim * 0.0;
            float atmosphericAlpha = atmosphericDensity * 0.15;
            float waveAlpha = waves * 0.1;
            
            float finalAlpha = baseAlpha + atmosphericAlpha + waveAlpha;
            finalAlpha *= pulse;
            
            // Add edge wisps (very transparent streaks at the edges)
            float edgeWisps = pow(rim, 4.0) * turbulent * 0.2;
            finalAlpha += edgeWisps;
            
            gl_FragColor = vec4(finalColor * finalRim, finalAlpha);
        }
    `;
    
    const material = new THREE.ShaderMaterial({
        vertexShader: atmosphereVertexShader,
        fragmentShader: atmosphereFragmentShader,
        uniforms: {
            glowColor: { value: new THREE.Color(color) },
            intensity: { value: 1.0 },
            time: { value: 0 }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    });
    
    const atmosphere = new THREE.Mesh(geometry, material);
    
    // Track atmosphere for shader updates
    shaderObjects.atmospheres.push(atmosphere);
    
    return atmosphere;
}

// ===== UPDATE FUNCTIONS =====
// Call these in your animation loop

// Update all planet shaders (to animate surface and lighting)
function updatePlanetShaders(planets, time, sunPosition) {
    planets.forEach(planet => {
        if (planet.material.uniforms) {
            planet.material.uniforms.time.value = time;
            if (sunPosition) {
                planet.material.uniforms.lightPosition.value.copy(sunPosition);
            }
        }
    });
}

// Update all sun shaders (for animation)
function updateSunShaders(suns, time) {
    suns.forEach(sun => {
        if (sun.material.uniforms) {
            sun.material.uniforms.time.value = time;
        }
    });
}

// Update starfield (for twinkling)
function updateStarfieldShader(starfield, time) {
    if (starfield.material.uniforms) {
        starfield.material.uniforms.time.value = time;
    }
}

// Update ring shaders (for animation)
function updateRingShaders(rings, time) {
    rings.forEach(ring => {
        if (ring.material.uniforms && ring.material.uniforms.time) {
            ring.material.uniforms.time.value = time;
        }
    });
}

// Update atmosphere glows (for animated haze)
function updateAtmosphereGlows(atmospheres, time) {
    atmospheres.forEach(atmosphere => {
        if (atmosphere.material.uniforms && atmosphere.material.uniforms.time) {
            atmosphere.material.uniforms.time.value = time;
        }
    });
}

// Store all shader-enabled objects for easy updating
const shaderObjects = {
    planets: [],
    suns: [],
    starfield: null,
    rings: [],
    atmospheres: []
};