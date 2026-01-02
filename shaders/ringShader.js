// ringShader.js
// Realistic planetary rings with particle bands, gaps, and transparency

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

