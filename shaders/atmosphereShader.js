// atmosphereShader.js
// Enhanced atmosphere glow effect for planets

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

